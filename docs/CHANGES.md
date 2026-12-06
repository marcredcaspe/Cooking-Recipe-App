# What was fixed and changed

Version 2.0 (December 2026). Each item lists the problem found in the old version and the fix.

## It would not run

| Problem | Evidence | Fix |
| --- | --- | --- |
| Needed XAMPP's MySQL running, otherwise every page crashed | `SQLSTATE[HY000] [2002] No connection could be made` in `laravel.log` | Switched to **SQLite** (`database/database.sqlite`). No Apache/MySQL needed; `start.bat` sets everything up. |
| Front-end never built | `Vite manifest not found` in `laravel.log` | `start.bat` runs `npm run build`; README documents it. |
| `composer run dev` failed on Windows | `pail` needs the `pcntl` extension, which Windows PHP does not have | Dev script now runs only `php artisan serve` + Vite. |
| Uploaded photos showed as broken images | Needed `php artisan storage:link`, which often fails on Windows | Photos are served by a `/media/...` route; no symlink required. |

## Crashes and broken features

| Problem | Fix |
| --- | --- |
| **"Remember me" crashed login**: the `Users` table had no `remember_token` column. | Column added; covered by a test. |
| **Random recipe crashed** when TheMealDB was unreachable: the method declared an Inertia `Response` but returned a redirect. | Now always redirects to the recipe page; falls back to a saved recipe when offline. |
| **Search timed out after 30 s**: every API result was saved to the database one by one, with no HTTP timeout. | Search only lists results; a recipe is saved when it is opened or favourited. HTTP calls have 4 s connect and 8 s total timeouts, plus 2 retries. |
| Guests clicking a featured recipe were sent to the login page. | Reading recipes is public; only saving and writing need an account. |
| Recipe page loaded edit/delete code but showed **no Edit or Delete buttons**. | Owner sees Edit and Delete (with a confirmation dialog). |
| **Any user's recipe was marked "editable"** (`canEdit` was true for every USER recipe). | `MealPolicy`: only the author can edit or delete their own recipe; API recipes are read-only. |
| The create form had no photo field, no category, uncontrolled inputs and showed no validation errors. | New form page: photo upload or link with preview, category, cuisine, video link, one-box-per-ingredient/step editor, error summary. |
| "Forgot password?" link never appeared (`canResetPassword` was never passed). | Passed from the controller. |
| `/meal/test` was unreachable (shadowed by `/meal/{mealId}`). | Debug routes removed (see security). |
| The same flash message would not show twice; success messages for favourites never appeared on some pages. | One toast component with a unique id per message, on every page. |
| Search terms were not URL-encoded when calling TheMealDB (`?s={$query}`). | Query parameters are passed as arrays and encoded by the HTTP client. |
| Duplicate model `FavoriteRecipe` pointing at the same table. | Kept as a deprecated alias of `UserFavorite`. |
| Step parsing left "STEP 1"/"1." labels in some recipes. | One tested parser in `MealDBService::steps()`. |

## Requirements from the team notes that were missing

| Requirement ("Add recipe input field.txt", "Final Project API cooking recipe.txt") | Now |
| --- | --- |
| Search the database first, then the API, then show "no recipe found, do you want to add this recipe?" with a button to the add form | Done; the search term pre-fills the recipe title. |
| Filter favourites by date; search favourites by name | Done in My Kitchen → Favorites. |
| Update favourites (CRUD) | Personal cooking note on each favourite (add, edit, clear). |
| Recipe picture optional; ingredients and instructions saved in the database | Done (upload or link; one row per ingredient/step). |
| Delete and Update recipe buttons | Shown to the author on the recipe page and in My Kitchen. |
| Narrative "Adventure through the cooking jungle" + burger colour scheme | Home page told in six burger-layer chapters using the team palette; Framer Motion animations. |

## Security fixes

See [SECURITY.md](SECURITY.md) for the full list. The most serious ones:

1. **Account takeover**: `POST /meal/test-submit` let any signed-in user call `User::updateOrCreate` with
   *another user's id*, changing that person's name, e-mail and password. `POST /users` and `POST /meals`
   let anyone create users or set any `user_id`. All three routes and the "Meal Data Console" page were removed.
2. **TLS verification was disabled** (`Http::withoutVerifying()`) for all API calls. It is on again.
3. **No brute-force protection** on login. Now 5 failed attempts per e-mail + IP lock the form for 60 s,
   and every form route has a rate limit.
4. **Unvalidated photo links** (any string, e.g. `javascript:`) were stored. Only `http(s)` URLs are accepted;
   uploads must be real JPG/PNG/WebP images up to 2 MB and get random file names.
5. Client-chosen primary keys: user and recipe ids are now always generated on the server.

## Interface (HCI / accessibility)

The old dashboard was one very long page of full-screen coloured bands. It was replaced with a standard,
predictable layout: a header with navigation, a Browse page, a recipe page, a form page and a tabbed
"My Kitchen". Details are in [HCI-ACCESSIBILITY.md](HCI-ACCESSIBILITY.md).
