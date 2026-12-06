# Technical implementation, challenges and solutions

## Implementation overview

| Layer | Technology | Where |
| --- | --- | --- |
| Backend | Laravel 12 (PHP 8.2+) | `app/`, `routes/`, `database/` |
| Frontend | React 19 pages, Tailwind CSS 4, Framer Motion | `resources/js/`, `resources/css/app.css` |
| 3D | Three.js (six procedural dishes, no model files) | `resources/js/Components/Story/` |
| Bridge | Inertia.js 2 (SPA navigation, no full page reloads, no separate REST API) | `HandleInertiaRequests`, `resources/js/app.jsx` |
| Database | SQLite by default (MySQL/PostgreSQL also work) | `database/database.sqlite`, migrations |
| External API | TheMealDB via Laravel's HTTP client | `app/Services/MealDBService.php` |

### Request flow example: searching "adobo"

1. React `Recipes/Index` calls `router.get('/recipes', { q: 'adobo' })` (Inertia XHR, no reload).
2. `MealController@index` validates the query and searches the `Meals` table first.
3. Only if the database has no match, `MealDBService::search()` calls `search.php?s=adobo`
   (4 s connect / 8 s total timeout, 2 retries, cached 1 hour).
4. Results come back as page props; React renders them with `RecipeGrid`.
5. When a cook opens or favourites an online recipe, `MealDBService::persist()` saves it, its
   ingredients and its steps in one database transaction.

### API data synchronisation

| Concern | Approach |
| --- | --- |
| Data consistency | An API recipe is copied into `Meals`, `Meal_Ingredients`, `Meal_Steps` when it is opened or favourited, so favourites keep working even if TheMealDB later changes or removes the dish. Opening it again refreshes the copy. |
| Caching strategy | Search, category and lookup answers cached for 60 minutes; the category list for a day; random results never cached; failed answers never cached. |
| Error handling | Every call is wrapped: timeouts, HTTP errors and bad JSON are logged and turned into an empty result plus an on-screen notice. "Surprise me" falls back to a saved recipe when offline. Unknown ids show a friendly 404 page. |

### Scroll story (home page)

- `Welcome.jsx` has six full-height chapters. An `IntersectionObserver` finds the chapter crossing the middle of the screen; a scroll listener (throttled with `requestAnimationFrame`) measures progress through the story.
- `ColorStage.jsx` draws the chapter colour behind the page. A new colour grows as a circle (`clip-path`) from where the burger is, over the old colour.
- `dishes.js` builds six dishes from Three.js shapes: burger (lathe buns, bumpy patty, drooping cheese, instanced sesame seeds), salad bowl, spaghetti with meatballs (torus noodles), fried chicken (bumpy drumsticks), chocolate cake with drips, and a pizza cut into eight wedges with one slice pulled out. Each dish is a list of parts with a home position and a fly-away direction.
- `Food3D.jsx` runs the scene. The page passes `{ index, align, progress, follow, visible }` through a ref, so scrolling never re-renders React. On a chapter change the current dish's parts fly apart one after another (top first) and the next dish lands piece by piece (base first, with a small overshoot), while the plate eases to the free side of the text.
- Performance: Three.js is code-split (`React.lazy`) so other pages never download it; pixel ratio capped at 1.75; rendering stops when the tab is hidden, when paused or reduced-motion has nothing new to draw, and at the footer; everything is disposed when you leave the page.
- Robustness: if WebGL is missing or the GPU context is lost, the chapter's dish is shown as a large emoji instead.

## Challenges and solutions

| Challenge | Solution |
| --- | --- |
| The app only ran when XAMPP's MySQL was started, so demos failed on other laptops. | Switched to SQLite and wrote `start.bat`, which checks PHP/Composer/Node, migrates an old MySQL `.env`, builds the UI and starts the server. |
| Search froze for 30 s and hit PHP's time limit because every API result was saved one by one, with no timeout. | Search now only lists results; saving happens on demand. Added timeouts, retries and caching. |
| SSL errors on Windows PHP (`cURL error 77`: php.ini points to `C:/xampp/php/extras/ssl/cacert.pem`, which does not exist) led the old code to use `Http::withoutVerifying()`, which is unsafe. | TLS verification stays on. `MealDBService` uses PHP's CA file when it exists, otherwise the Mozilla CA bundle shipped in `storage/certs/cacert.pem` (or `MEALDB_CA_BUNDLE` if set). |
| `bootstrap/cache` was reported as not writable inside the OneDrive-synced Documents folder, so Laravel could not start. | `start.bat` detects this and points Laravel's cache files to `storage/framework/cache` instead. |
| The local `node_modules` was damaged (JSX pasted into Vite's own files), so the build failed. | `start.bat` runs `npm ci` to reinstall cleanly when the build fails. |
| Inline script blocked by our Content Security Policy. | A per-request CSP nonce (`Vite::useCspNonce()`) lets only Vite's own scripts run. |
| Uploaded photos did not show because `storage:link` (a symlink) often fails on Windows. | Photos are streamed by a dedicated `/media/...` route that only serves randomly-named image files. |
| A leftover test route allowed any user to overwrite another user's password. | Removed all debug routes; added `MealPolicy` and server-generated ids; covered by tests. |
| "Remember me" crashed the login. | Added the `remember_token` column to the custom `Users` table. |
| TheMealDB instructions mix "STEP 1", "1." and blank lines. | One parser (`MealDBService::steps()`) with unit tests turns them into clean numbered steps. |
| Making the story visible without hurting usability. | The home page is a burger built chapter by chapter in the team's colours; navigation, search and forms stay conventional so the story never gets in the way. |
| A 3D scene behind text can hurt readability, performance and motion-sensitive users. | The dish only uses the side the text leaves free, sits on its own layer that never takes clicks, can be paused, respects "reduce motion", and falls back to CSS without WebGL. |

## Testing

`php artisan test` (or `test.bat`) runs 34 tests with an in-memory database and faked HTTP,
so they pass offline and never touch real data. The photo-upload test is skipped when PHP's GD extension is off (uploads themselves still work).
