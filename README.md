# Protein Log: Netlify + Supabase

Text-based protein tracking. Frontend (`public/`), serverless functions (`netlify/functions/`) and database (Supabase) are all yours. No photo features, no third-party builder services.

## 1. Supabase (database + login)
1. Create a free project at supabase.com.
2. SQL Editor → paste `supabase/migrations/001_init.sql` → Run. (Safe to re-run; it never deletes data.)
3. Settings → API: copy the **Project URL** and the **anon public** key. Never use the `service_role` key.
4. Authentication → Providers → Email: enable. Create your account in the app, then (if the app is only for you) turn **off "Allow new users to sign up"** so strangers cannot use your AI credits.

## 2. AI provider
Pick one you have an account with (`openai` or `anthropic`; any OpenAI-compatible service works via `AI_BASE_URL`). Create an API key and note the model name you want to use.

## 3. Netlify
Push this folder to GitHub/GitLab and "Import project" in Netlify (or run `npx netlify deploy --prod`). Drag-and-drop "Netlify Drop" does NOT deploy functions. Build command: none. Publish directory: `public` (already in `netlify.toml`).

Site settings → Environment variables:

| Variable | Value |
|---|---|
| `SUPABASE_URL` | Project URL |
| `SUPABASE_ANON_KEY` | anon public key |
| `AI_PROVIDER` | `openai` or `anthropic` |
| `AI_API_KEY` | your provider key (secret) |
| `AI_MODEL` | model name from your provider |
| `AI_BASE_URL` | optional |

Redeploy after setting them. Open the site on your phone → Share → Add to Home Screen.

## Notes
- Your meal text is sent only to the provider you configure, via `/api/analyse`, which first checks the caller is signed in.
- Netlify's free tier limits function run time (about 10 s); the function aborts the AI call at 9 s.
- `meals.items` is JSON ([{name, portion, protein}]); daily totals and statistics are calculated from saved meals in the app.
- Local dev: `npx netlify dev` with a `.env` copied from `.env.example`.
