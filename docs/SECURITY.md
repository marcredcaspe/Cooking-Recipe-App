# Security (Secure SDLC)

Security was handled in every phase, not added at the end:

| SDLC phase | Security activity |
| --- | --- |
| Requirements | Listed what must be protected (accounts, users' recipes) and who may do what (table below). |
| Design | Threat model (STRIDE) and a control for each threat. |
| Implementation | Framework protections kept on, input validated on the server, least privilege via policies. |
| Testing | Automated tests for authorisation, rate limiting, upload validation, headers and removed routes. |
| Deployment | Production checklist below. |
| Maintenance | `composer audit` and `npm audit` before each release; logs reviewed for `TheMealDB unreachable` and lockouts. |

## Who may do what

| Action | Guest | Signed-in cook | Recipe author |
| --- | :-: | :-: | :-: |
| Browse, search, read recipes | ✓ | ✓ | ✓ |
| Save favourites | | ✓ | ✓ |
| Write a recipe | | ✓ | ✓ |
| Edit / delete a recipe | | | ✓ (own USER recipes only) |

Enforced on the server by the `auth` middleware and `App\Policies\MealPolicy`, never only by hiding buttons.

## Threat model (STRIDE) and controls

| Threat | Example | Control in this app |
| --- | --- | --- |
| **S**poofing | Password guessing | Login throttled: 5 failures per e-mail+IP → 60 s lock; route-level `throttle` on all forms; same error for wrong e-mail or password. Session id regenerated on login; invalidated on logout. |
| **T**ampering | Editing someone else's recipe; choosing your own user id | `MealPolicy` checks ownership on edit/update/delete; ids generated server-side; `$fillable` excludes keys. |
| **R**epudiation | "I didn't delete that" | Recipes record `user_id` and timestamps; Laravel logs errors and lockouts. |
| **I**nformation disclosure | Password hash sent to the browser; account enumeration | Only `id`, `name`, `email` are shared with the front-end; password-reset gives the same answer for every e-mail; `APP_DEBUG=false` in production hides stack traces; no source maps in builds. |
| **D**enial of service | Hammering search or the external API | Rate limits per route; 4 s / 8 s HTTP timeouts with 2 retries; API answers cached for 1 hour; failures never cached. |
| **E**levation of privilege | Old debug routes that created/overwrote users | Removed (`/users`, `/meals`, `/meal/test`, `/meal/test-submit`). A test proves they are gone. |

## OWASP Top 10 (2021) mapping

| Risk | How it is handled |
| --- | --- |
| A01 Broken access control | Policies, `auth` middleware, route patterns for ids, media route limited to `recipes/<random>.<jpg|png|webp>`. |
| A02 Cryptographic failures | Bcrypt password hashing (model cast), encrypted sessions (`SESSION_ENCRYPT=true`), HSTS when served over HTTPS, TLS verification on for TheMealDB. |
| A03 Injection | Eloquent parameter binding; LIKE wildcards escaped; React escapes output (no `dangerouslySetInnerHTML`). |
| A04 Insecure design | Threat model above; error prevention in the UI (confirm dialogs, unsaved-changes warning). |
| A05 Security misconfiguration | `SecurityHeaders` middleware: CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP. |
| A06 Vulnerable components | Locked versions (`composer.lock`, `package-lock.json`); run `composer audit` / `npm audit`. |
| A07 Identification & auth failures | Password policy (min 8, letters + numbers), throttling, session regeneration, CSRF tokens on every form. |
| A08 Software & data integrity (front end) | The 3D burger and the poster font are bundled with the app (no CDN, no model downloads), so the strict CSP stays unchanged. |
| A08 Software & data integrity | Uploads re-validated as images by content (not by name), stored with random names outside the web root. |
| A09 Logging & monitoring | Laravel log records API failures and lockout events. |
| A10 SSRF | The server never fetches user-supplied URLs; photo links are only shown in the browser. |

## File uploads

- Accepted: JPG, PNG, WebP; max 2 MB; max 4000 × 4000 px. Checked by file content (`image`, `mimes`).
- Saved under `storage/app/public/recipes/` with a random 40-character name (the original name is discarded).
- Served by `MediaController` with `Content-Security-Policy: default-src 'none'` and `nosniff`.
- Old photos are deleted when replaced or when the recipe is deleted.

## Production checklist

- [ ] `APP_ENV=production`, `APP_DEBUG=false`, new `APP_KEY`
- [ ] Serve over HTTPS and set `SESSION_SECURE_COOKIE=true`
- [ ] `php artisan config:cache route:cache view:cache`
- [ ] `composer install --no-dev --optimize-autoloader` and `npm run build`
- [ ] Remove or change the demo account (`demo@kusina.test`) created by the seeder
- [ ] Back up `database/database.sqlite` and `storage/app/public/recipes`
- [ ] `composer audit` and `npm audit` report no high-severity issues (at the time of this fix `npm audit` listed 16 issues in build tools; run `npm audit fix` and re-test)
