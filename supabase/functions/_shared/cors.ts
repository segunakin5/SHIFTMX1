/* ─────────────────────────────────────────────────────────────────────────────
 * Shared CORS helper for all Supabase Edge Functions
 * ───────────────────────────────────────────────────────────────────────────── */

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

/** Standard OPTIONS preflight handler */
export function handleCors(req: Request): Response | null {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  return null;
}

/** JSON response helper */
export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

/** Error response helper */
export function errorResponse(message: string, status = 400): Response {
  return json({ error: message }, status);
}
