# Content manager setup

The site is exported as static files. Supabase stores shared content and authenticates the admin PIN; Vercel serves the static site. No server key is sent to the browser.

## 1. Supabase project and admin user

The Supabase project **caade-content** has been created in the Frankfurt region. [Open its dashboard](https://supabase.com/dashboard/project/qhlalmufishtydodarzf). Its Project URL is `https://qhlalmufishtydodarzf.supabase.co`.

The database table, row-level security policies, and public `site-media` bucket for the CMS/content setup are already set up. The applied SQL for that CMS/content setup is saved in `supabase/schema.sql`; it does not configure the contact endpoint migrations or `RATE_LIMIT_PEPPER`.

Create one confirmed user in Supabase **Authentication > Users** with email `ahmedlubbad920@gmail.com` and set its password to your CMS PIN (at least 8 characters). Then disable public sign-ups in **Authentication > Settings**. Do not put the PIN in this repository.

In **Authentication > URL Configuration**, set **Site URL** to `https://caade.vercel.app`. Add `https://caade.vercel.app/admin/` to **Redirect URLs** so password recovery returns to the CMS. For local development, also allow `http://localhost:3000/admin/`.

## 2. Configure Vercel

Add these environment variables to the Vercel project, then redeploy once:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://qhlalmufishtydodarzf.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable key (`sb_publishable_...`) from the project's API keys page |
| `NEXT_PUBLIC_CMS_ADMIN_EMAIL` | `ahmedlubbad920@gmail.com` |
| `NEXT_PUBLIC_SITE_URL` | `https://caade.vercel.app` |

The publishable key is intended for client use. Never put a Supabase service-role or secret key in a `NEXT_PUBLIC_` variable or in the site. Row-level security limits writes to the admin email in the SQL policies.

For local development, put the same values in `.env.local`.

## 3. Use the manager

Click the logo in the footer, enter the admin PIN, choose a section, then add, edit, or delete an item. Text fields have Arabic and English versions. Images can use an existing `/media/...` path, an HTTPS URL, or be uploaded to the public `site-media` bucket.

The first save copies the current built-in content into the shared database. Later edits are available to all visitors without another Vercel deployment. Visitors see the latest content when a page loads or reloads.

The Supabase Free plan has usage limits, and Supabase may pause a Free project after a week of low activity. A paused database needs to be resumed in the Supabase dashboard before live content and admin login work again; the site falls back to its built-in files while the store is unavailable.
\n## Contact form\n\nSee [CONTACT.md](./CONTACT.md) for the contact form migration, Edge Function, Resend secrets, and anti-spam setup.\n