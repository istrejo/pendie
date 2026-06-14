const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';

export class TokenRefreshError extends Error {
  constructor(public reason: string) {
    super(`Google token refresh failed: ${reason}`);
  }
}

export interface RefreshedToken {
  access_token: string;
  expires_in: number;
}

export async function refreshAccessToken(refreshToken: string): Promise<RefreshedToken> {
  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: Deno.env.get('GOOGLE_CLIENT_ID')!,
      client_secret: Deno.env.get('GOOGLE_CLIENT_SECRET')!,
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new TokenRefreshError(data.error ?? `http_${res.status}`);
  }
  return { access_token: data.access_token, expires_in: data.expires_in };
}
