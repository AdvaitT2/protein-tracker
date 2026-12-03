// Public Supabase settings for the browser (the anon key is designed to be public; RLS protects data).
export default async () => {
  const { SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY)
    return new Response(JSON.stringify({ error: "Missing SUPABASE_URL / SUPABASE_ANON_KEY." }), { status: 500, headers: { "Content-Type": "application/json" } });
  return new Response(JSON.stringify({ url: SUPABASE_URL, anon: SUPABASE_ANON_KEY }), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
};
export const config = { path: "/api/config" };
