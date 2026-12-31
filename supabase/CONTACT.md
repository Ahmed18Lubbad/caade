# Contact form setup

The browser form uses the public Supabase URL and publishable/anon key to invoke the `send-contact` Edge Function. The function validates the payload, checks the honeypot and rate limit, and inserts `name`, `email`, `subject`, and `message` directly into `public.messages`. It does not call an email provider.

## Local frontend configuration

Create `.env.local` in the repository root:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://qhlalmufishtydodarzf.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable-or-anon-key-from-the-Supabase-dashboard>
```

Only use a publishable key (or the legacy anon key) in `NEXT_PUBLIC_` variables. Never put a service-role key or secret key in frontend configuration.

## Database and function deployment

Link the project and apply all migrations, including the message subject column and the atomic rate-limit RPC:

```sh
supabase link --project-ref qhlalmufishtydodarzf
supabase db push
```

Generate at least 32 random bytes and save the result as a Supabase Edge Function secret. For example, with Node.js:

```sh
PEPPER=$(node -e "process.stdout.write(require('node:crypto').randomBytes(48).toString('base64url'))")
supabase secrets set --project-ref qhlalmufishtydodarzf "RATE_LIMIT_PEPPER=$PEPPER"
unset PEPPER
```

Then deploy the function:

```sh
supabase functions deploy send-contact --project-ref qhlalmufishtydodarzf
```

Supabase supplies `SUPABASE_URL` and the server-side key to the Edge Function. The function accepts browser origins `https://caade.vercel.app`, `http://localhost:3000`, and `http://127.0.0.1:3000`.

## Local development

Start the Next.js site with `npm run dev` and open `http://localhost:3000/ar/contact/`. The public frontend key is required for the browser client; the Edge Function must also be deployed with its database and `RATE_LIMIT_PEPPER` secrets configured for a real submission.

The form keeps entered values after a failed request and clears them only after the function confirms a successful database insert. The function applies field validation, a hidden honeypot, and per-email rate limiting. IP-based limits remain disabled because request IP headers are untrusted in this deployment.

Run the local function checks with:

```sh
node scripts/test-send-contact-rate-limit.mjs
```
