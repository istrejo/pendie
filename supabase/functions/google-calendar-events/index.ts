import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { refreshAccessToken, TokenRefreshError } from '../_shared/google-token.ts';
import { checkRateLimit } from '../_shared/rate-limit.ts';
import { decryptToken } from '../_shared/crypto.ts';

const GOOGLE_EVENTS_URL = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const EXPIRY_MARGIN_MS = 60 * 1000;

interface NormalizedEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  isAllDay: boolean;
  location: string | null;
  hangoutLink: string | null;
}

// deno-lint-ignore no-explicit-any
function normalizeEvent(item: any): NormalizedEvent {
  const isAllDay = !item.start?.dateTime;
  return {
    id: item.id,
    title: item.summary ?? '(no title)',
    start: item.start?.dateTime ?? item.start?.date ?? '',
    end: item.end?.dateTime ?? item.end?.date ?? '',
    isAllDay,
    location: item.location ?? null,
    hangoutLink: item.hangoutLink ?? item.conferenceData?.entryPoints?.[0]?.uri ?? null,
  };
}

/**
 * Resolves the refresh token from the connection row.
 * Prefers the encrypted column; falls back to the plaintext column
 * for connections created before encryption was introduced.
 */
async function resolveRefreshToken(conn: {
  refresh_token_encrypted?: string | null;
  refresh_token?: string | null;
}): Promise<string | null> {
  if (conn.refresh_token_encrypted) {
    return decryptToken(conn.refresh_token_encrypted);
  }
  return conn.refresh_token ?? null;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const { timeMin, timeMax, timeZone } = await req.json().catch(() => ({}));
  if (!timeMin || !timeMax || !timeZone) {
    return jsonResponse(400, { error: 'timeMin, timeMax and timeZone are required' });
  }

  const jwt = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );
  const { data: { user }, error: userError } = await admin.auth.getUser(jwt);
  if (userError || !user) {
    return jsonResponse(401, { error: 'unauthorized' });
  }

  // Rate limit: fixed 1-minute window, 30 requests per user for this function
  const rateLimit = await checkRateLimit(admin, user.id, 'google-calendar-events');
  if (!rateLimit.allowed) {
    return rateLimit.response!;
  }

  const { data: conn } = await admin
    .from('calendar_connections')
    .select('refresh_token, refresh_token_encrypted, access_token, access_expires_at')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!conn) {
    return jsonResponse(200, { connected: false, events: [] });
  }

  // Resolve refresh token (prefers encrypted, falls back to plaintext)
  const resolvedRefreshToken = await resolveRefreshToken(conn).catch(() => null);
  if (!resolvedRefreshToken) {
    return jsonResponse(200, { connected: false, needsReconnect: true, events: [] });
  }

  let accessToken = conn.access_token;
  const isExpiring =
    !accessToken ||
    !conn.access_expires_at ||
    new Date(conn.access_expires_at).getTime() <= Date.now() + EXPIRY_MARGIN_MS;

  if (isExpiring) {
    try {
      const refreshed = await refreshAccessToken(resolvedRefreshToken);
      accessToken = refreshed.access_token;
      await admin
        .from('calendar_connections')
        .update({
          access_token: accessToken,
          access_expires_at: new Date(Date.now() + refreshed.expires_in * 1000).toISOString(),
        })
        .eq('user_id', user.id);
    } catch (e) {
      if (e instanceof TokenRefreshError && e.reason === 'invalid_grant') {
        // User revoked access in their Google account
        return jsonResponse(200, { connected: false, needsReconnect: true, events: [] });
      }
      return jsonResponse(502, { error: 'token_refresh_failed' });
    }
  }

  const url = new URL(GOOGLE_EVENTS_URL);
  url.searchParams.set('timeMin', timeMin);
  url.searchParams.set('timeMax', timeMax);
  url.searchParams.set('timeZone', timeZone);
  url.searchParams.set('singleEvents', 'true');
  url.searchParams.set('orderBy', 'startTime');

  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (res.status === 401 || res.status === 403) {
    return jsonResponse(200, { connected: false, needsReconnect: true, events: [] });
  }
  if (!res.ok) {
    return jsonResponse(502, { error: 'calendar_fetch_failed' });
  }

  const body = await res.json();
  const events = (body.items ?? [])
    .filter((item: { status?: string }) => item.status !== 'cancelled')
    .map(normalizeEvent);

  return jsonResponse(200, { connected: true, events });
});
