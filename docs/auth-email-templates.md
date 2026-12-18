# Supabase auth email templates

Why: the default templates link to `https://<project>.supabase.co/auth/v1/verify?token=pkce_...&redirect_to=.../auth/callback`.
That link has two problems:

1. Any GET consumes the one-time token. Mail scanners (Gmail, Outlook Safe Links) and Resend click tracking open it
   before the user does, so the user gets "Email link is invalid or has expired".
2. It uses PKCE: the code verifier lives only in the browser that requested the link, so opening the email on a phone
   or another browser fails with "Navegador diferente detectado".

The templates below send the user to `/auth/confirm` on our site instead. That page only verifies the token when the
user clicks "Confirmar acceso" (`supabase.auth.verifyOtp({ token_hash, type })`), which needs no code verifier and is
not triggered by prefetching. The old `/auth/callback` keeps working for links already sent and for OAuth/password reset.

## Where to paste

Supabase Dashboard -> project `chqgylghpuzcqzkbuhsk` -> Authentication -> Emails -> Templates.
Rollout order: deploy `/auth/confirm` and the `/auth/callback` token_hash forward to prod (main) BEFORE pasting these
templates. Pasting first sends every prod magic link to a page prod does not have yet.

The link uses `{{ .RedirectTo }}`, the `emailRedirectTo` the app sends (`<origin>/auth/callback`). Staging and prod share
one Supabase project, so `{{ .SiteURL }}` would send staging logins to prod; `{{ .RedirectTo }}` keeps each origin.
`/auth/callback` forwards `?token_hash=...` to `/auth/confirm`. Both origins must be in Authentication -> URL
Configuration -> Redirect URLs.

## Magic Link

Subject: `Tu enlace para entrar a JCV Fitness`

```html
<h2>Inicia sesion en JCV Fitness</h2>
<p>Toca el boton para entrar a tu cuenta. El enlace sirve una sola vez.</p>
<p>
  <a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email"
     style="display:inline-block;padding:12px 24px;background:#22d3ee;color:#000;font-weight:bold;border-radius:12px;text-decoration:none">
    Iniciar sesion
  </a>
</p>
<p>Si no pediste este correo, ignoralo.</p>
```

## Confirm signup

Subject: `Confirma tu cuenta de JCV Fitness`

```html
<h2>Confirma tu cuenta</h2>
<p>Toca el boton para confirmar tu correo y entrar a JCV Fitness.</p>
<p>
  <a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email"
     style="display:inline-block;padding:12px 24px;background:#22d3ee;color:#000;font-weight:bold;border-radius:12px;text-decoration:none">
    Confirmar cuenta
  </a>
</p>
<p>Si no creaste una cuenta, ignora este correo.</p>
```

`type=email` is correct for both templates: `signup` and `magiclink` are deprecated values of `verifyOtp` `type`.

## Disable Resend click tracking for auth emails

Resend rewrites links through `awstrack.me` when click tracking is on. Supabase recommends turning tracking off for
auth emails. In Resend -> Domains -> `jcv24fitness.com` -> Configuration, turn off **Click tracking** (and Open tracking
if you do not use it). The `/auth/confirm` button already protects against prefetch, so this is defense in depth.

## Verify

Run the QA agent (`.claude/agents/qa-agent.md`), Check 2. The email link must point to
`https://jcv24fitness.com/auth/confirm?token_hash=...&type=email`, and opening it in a fresh browser must land on `/dashboard`.

Sources:
- https://supabase.com/docs/guides/auth/auth-email-templates (Email prefetching, Email tracking)
- https://supabase.com/docs/guides/auth/auth-email-passwordless
- https://supabase.com/docs/reference/javascript/auth-verifyotp
