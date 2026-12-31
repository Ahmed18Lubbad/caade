# Contact form setup

The public contact form invokes the `send-contact` Edge Function. The function saves each message directly in the Supabase `public.messages` table. No external email provider is required. The browser receives only the existing public Supabase URL and publishable key.

## Configure and apply

1. Set the Edge Function secret used by the rate limiter:

   ```sh
   supabase secrets set --project-ref qhlalmufishtydodarzf \
     RATE_LIMIT_PEPPER="use-a-long-random-value-at-least-32-bytes"
   ```

   Supabase provides its server key to hosted Edge Functions through `SUPABASE_SECRET_KEYS`. The handler also accepts the legacy `SUPABASE_SERVICE_ROLE_KEY` if the project needs it. Never set either key in a `NEXT_PUBLIC_` variable.

2. Apply the database migration:

   ```sh
   supabase link --project-ref qhlalmufishtydodarzf
   supabase db push
   ```

   The migration creates `public.messages`, enables RLS, and grants table access only to `service_role`. It creates no public policies.

3. Deploy the function after reviewing the code:

   ```sh
   supabase functions deploy send-contact --project-ref qhlalmufishtydodarzf
   ```

4. Build and publish the site through the normal Vercel workflow. The site must have `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` configured.

## Local function testing

For local Supabase, create an ignored `supabase/functions/.env` file with `RATE_LIMIT_PEPPER` and `SUPABASE_SERVICE_ROLE_KEY`. Serve the function with:

```sh
supabase functions serve send-contact --env-file supabase/functions/.env
```

The function accepts the production site and `http://localhost:3000` / `http://127.0.0.1:3000` for local browser testing.

## Abuse protection

The form includes a hidden honeypot as a basic filter. CORS only controls browser access; it does not stop direct scripts. Add Cloudflare Turnstile and validate its token in the Edge Function before enabling the form for high-volume public use.
