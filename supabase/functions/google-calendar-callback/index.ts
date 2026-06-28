import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { encryptToken } from '../_shared/crypto.ts';

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo';
const STATE_MAX_AGE_MS = 10 * 60 * 1000;

/**
 * Builds a redirect response for the given platform.
 * Validates that the corresponding APP_{PLATFORM}_REDIRECT env var is set.
 * Returns a 500 JSON response (not a redirect) if the env var is missing or empty
 * to prevent open-redirect vulnerabilities.
 */
function redirectTo(platform: 'web' | 'native', params: Record<string, string>): Response {
  const varName = platform === 'native' ? 'APP_NATIVE_REDIRECT' : 'APP_WEB_REDIRECT';
  const base = Deno.env.get(varName);

  if (!base || base.trim() === '') {
    return new Response(
      JSON.stringify({ error: 'redirect_configuration_missing', detail: `${varName} is not set` }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const url = new URL(base);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  return Response.redirect(url.toString(), 302);
}

function success(platform: 'web' | 'native'): Response {
  return platform === 'native'
    ? redirectTo('native', { status: 'success' })
    : redirectTo('web', { calendar: 'connected' });
}

function failure(platform: 'web' | 'native', reason: string): Response {
  return platform === 'native'
    ? redirectTo('native', { status: 'error', reason })
    : redirectTo('web', { calendar: 'error', reason });
}

Deno.serve(async (req: Request) => {
  const reqUrl = new URL(req.url);
  const code = reqUrl.searchParams.get('code');
  const state = reqUrl.searchParams.get('state');

  if (!state) {
    return failure('web', 'missing_state');
  }

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  const { data: stateRow } = await admin
    .from('oauth_states')
    .select('user_id, platform, created_at')
    .eq('state', state)
    .maybeSingle();
  if (!stateRow) {
    return failure('web', 'invalid_state');
  }

  // Single use: consume the state before any token exchange
  await admin.from('oauth_states').delete().eq('state', state);

  const platform = stateRow.platform as 'web' | 'native';
  if (Date.now() - new Date(stateRow.created_at).getTime() > STATE_MAX_AGE_MS) {
    return failure(platform, 'state_expired');
  }
  if (!code) {
    return failure(platform, reqUrl.searchParams.get('error') ?? 'missing_code');
  }

  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: Deno.env.get('GOOGLE_CLIENT_ID')!,
      client_secret: Deno.env.get('GOOGLE_CLIENT_SECRET')!,
      redirect_uri: `${Deno.env.get('SUPABASE_URL')}/functions/v1/google-calendar-callback`,
      grant_type: 'authorization_code',
    }),
  });
  const tokens = await tokenRes.json();
  if (!tokenRes.ok || !tokens.access_token) {
    return failure(platform, 'token_exchange_failed');
  }
  if (!tokens.refresh_token) {
    // prompt=consent should always yield one; without it the connection is unusable
    return failure(platform, 'no_refresh_token');
  }

  // Encrypt the refresh_token before storing — it never hits the DB in plaintext
  let refreshTokenEncrypted: string;
  try {
    refreshTokenEncrypted = await encryptToken(tokens.refresh_token);
  } catch {
    return failure(platform, 'encryption_failed');
  }

  const profile = await fetch(GOOGLE_USERINFO_URL, {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  })
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}));

  const { error: upsertError } = await admin.from('calendar_connections').upsert(
    {
      user_id: stateRow.user_id,
      provider: 'google',
      google_email: profile.email ?? null,
      scopes: tokens.scope ?? null,
      refresh_token_encrypted: refreshTokenEncrypted,
      access_token: tokens.access_token,
      access_expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
    },
    { onConflict: 'user_id' },
  );
  if (upsertError) {
    return failure(platform, 'storage_failed');
  }

  return success(platform);
});
