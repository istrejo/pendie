import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.readonly';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const { platform } = await req.json().catch(() => ({}));
  if (platform !== 'web' && platform !== 'native') {
    return jsonResponse(400, { error: 'platform must be "web" or "native"' });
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

  // One pending state per user: drop previous attempts before issuing a new nonce
  await admin.from('oauth_states').delete().eq('user_id', user.id);

  const { data: stateRow, error: stateError } = await admin
    .from('oauth_states')
    .insert({ user_id: user.id, platform })
    .select('state')
    .single();
  if (stateError || !stateRow) {
    return jsonResponse(500, { error: 'failed to create oauth state' });
  }

  const url = new URL(GOOGLE_AUTH_URL);
  url.searchParams.set('client_id', Deno.env.get('GOOGLE_CLIENT_ID')!);
  url.searchParams.set(
    'redirect_uri',
    `${Deno.env.get('SUPABASE_URL')}/functions/v1/google-calendar-callback`,
  );
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', CALENDAR_SCOPE);
  url.searchParams.set('access_type', 'offline');
  url.searchParams.set('prompt', 'consent');
  url.searchParams.set('state', stateRow.state);

  return jsonResponse(200, { url: url.toString() });
});
