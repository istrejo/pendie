import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2';
import { jsonResponse } from './cors.ts';

/**
 * Checks whether the request is within the rate limit for the given user and function.
 * Calls the `check_rate_limit` Postgres function that atomically upserts a counter
 * in the `function_rate_limits` table using a fixed 1-minute window.
 *
 * @returns `true` if the request is allowed, `false` if rate-limited.
 *   Already sends the 429 response and marks `responded` in the result.
 */
export async function checkRateLimit(
  admin: SupabaseClient,
  userId: string,
  functionName: string,
  limit = 30,
): Promise<{ allowed: boolean; response?: Response }> {
  try {
    const { data, error } = await admin.rpc('check_rate_limit', {
      p_user_id: userId,
      p_function_name: functionName,
      p_limit: limit,
    });

    if (error) {
      // If the RPC fails (e.g. table doesn't exist yet), allow the request
      // rather than breaking the function. Log to console for debugging.
      console.error(`Rate limit RPC error for ${functionName}:`, error);
      return { allowed: true };
    }

    const allowed = data === true;
    if (!allowed) {
      return {
        allowed: false,
        response: jsonResponse(429, {
          error: 'rate_limit_exceeded',
          retryAfter: `${Math.ceil((60000 - (Date.now() % 60000)) / 1000)}`,
        }),
      };
    }
    return { allowed: true };
  } catch (e) {
    console.error(`Rate limit check failed for ${functionName}:`, e);
    // Fail open — don't block legitimate requests if the rate limiter breaks
    return { allowed: true };
  }
}
