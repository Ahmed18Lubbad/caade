# Contact form setup

The public contact form invokes the `send-contact` Edge Function. The function saves each message using a server-side Supabase key, then sends an email through Resend. The browser receives only the existing public Supabase URL and publishable key.

## Configure and apply

1. Create a Resend API key and verify the domain or sender address used for `CONTACT_FROM`.
2. Set the Edge Function secrets:

   ```sh
   supabase secrets set --project-ref qhlalmufishtydodarzf \
     RESEND_API_KEY="your-resend-api-key" \
     CONTACT_TO="caade.coop@gmail.com" \
     CONTACT_FROM="CAADE <contact@your-verified-domain.example>"
   ```

   Supabase provides its secret API key to hosted Edge Functions through `SUPABASE_SECRET_KEYS`. The handler also accepts the legacy `SUPABASE_SERVICE_ROLE_KEY` if the project needs it. Never set either key in a `NEXT_PUBLIC_` variable.

3. Apply the database migration:

   ```sh
   supabase link --project-ref qhlalmufishtydodarzf
   supabase db push
   ```

   The migration creates `public.messages`, enables RLS, and grants table access only to `service_role`. It creates no public policies.

4. Deploy the function after reviewing the code:

   ```sh
   supabase functions deploy send-contact --project-ref qhlalmufishtydodarzf
   ```

5. Build and publish the site through the normal Vercel workflow. The site must have `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` configured.

## Local function testing

For local Supabase, create an ignored `supabase/functions/.env` file with `RESEND_API_KEY`, `CONTACT_TO`, `CONTACT_FROM`, and `SUPABASE_SERVICE_ROLE_KEY`. Serve the function with:

```sh
supabase functions serve send-contact --env-file supabase/functions/.env
```

The function currently accepts browser requests only from `https://caade.vercel.app`, so local browser submission is intentionally rejected until a local origin is temporarily added for development.

## Rate-limit and migration notes

- The `send-contact` function uses the contact rate-limit RPC (`check_contact_rate_limit`).
- `RATE_LIMIT_PEPPER` is required for non-honeypot submissions; valid honeypot submissions return success before reading it. Configure it as a secret in the deployment environment, with at least 32 bytes. Never commit, print, or expose it to the client.
- The current email-based rate limit is not a complete defense against distributed spam; IP limits are intentionally disabled in untrusted mode.
- The contact migrations have not been verified as applied remotely; remote migration history is UNKNOWN.
- Verify migration order and compatibility before deployment. Do not remove the old RPC until the deployed Edge Function is confirmed to use the new RPC.
- `supabase/schema.sql` documents CMS/content setup and is not a complete representation of contact endpoint migrations.
