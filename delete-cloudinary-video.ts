// Supabase Edge Function: delete-cloudinary-video
// Deletes ONE video from your Cloudinary account when the admin page asks.
// Your secret Cloudinary key lives here as a Supabase secret, never in admin.js.

const CLOUD_NAME = Deno.env.get('CLOUDINARY_CLOUD_NAME') ?? '';
const API_KEY = Deno.env.get('CLOUDINARY_API_KEY') ?? '';
const API_SECRET = Deno.env.get('CLOUDINARY_API_SECRET') ?? '';
const ADMIN_KEY = Deno.env.get('ADMIN_DELETE_KEY') ?? '';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-admin-key',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

async function sha1Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// Compare passphrases without leaking how many characters matched
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  try {
    if (!CLOUD_NAME || !API_KEY || !API_SECRET || !ADMIN_KEY) {
      return json({ ok: false, error: 'Function secrets are not set in Supabase yet.' }, 500);
    }

    const sentKey = req.headers.get('x-admin-key') ?? '';
    if (!safeEqual(sentKey, ADMIN_KEY)) {
      return json({ ok: false, error: 'Wrong admin passphrase.' }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const publicId = typeof body.public_id === 'string' ? body.public_id : '';
    if (
      !publicId ||
      publicId.length > 200 ||
      publicId.startsWith('/') ||
      publicId.includes('..') ||
      !/^[A-Za-z0-9_\-\/.]+$/.test(publicId)
    ) {
      return json({ ok: false, error: 'Invalid public_id.' }, 400);
    }

    // Cloudinary signature: sorted params joined with &, secret appended, SHA-1
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = await sha1Hex(
      `invalidate=true&public_id=${publicId}&timestamp=${timestamp}${API_SECRET}`
    );

    const form = new URLSearchParams({
      public_id: publicId,
      timestamp: String(timestamp),
      invalidate: 'true',
      api_key: API_KEY,
      signature
    });

    const cloudRes = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/destroy`, {
      method: 'POST',
      body: form
    });
    const data = await cloudRes.json().catch(() => ({}));

    const result = data?.result;
    if (cloudRes.ok && (result === 'ok' || result === 'not found')) {
      return json({ ok: true, result });
    }
    return json(
      { ok: false, error: data?.error?.message ?? `Cloudinary refused the request (HTTP ${cloudRes.status}).` },
      502
    );
  } catch (err) {
    return json({ ok: false, error: String(err) }, 500);
  }
});