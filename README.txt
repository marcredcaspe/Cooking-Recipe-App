# Kusina Recipes

**"Adventure through the cooking jungle: food tastes better when shared."**

IT 110 (Web Systems and Technologies) Final Project. Browse and search recipes from our own
kitchen and from [TheMealDB](https://www.themealdb.com), save favourites with personal notes,
and write your own recipes with photos, ingredients and steps.

Team: Marc (backend, database) · Carl (styling & UI) · Eian (frontend, login) · Romeo (Inertia bridge, login)

**Stack:** Laravel 12 · Inertia.js 2 · React 19 · Tailwind CSS 4 · Three.js · Framer Motion · SQLite
**Runs without XAMPP:** no Apache and no MySQL. PHP's built-in server and a single SQLite file
are enough. (The code is database-agnostic: to use MySQL or PostgreSQL instead, set
`DB_CONNECTION`, `DB_HOST`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` in `.env` and run
`php artisan migrate --seed`.)

---

## Quick start (Windows)

1. Install, once: **PHP 8.2+**, **Composer**, and **Node.js LTS**.
   PHP from XAMPP (`C:\xampp\php`) also works; only Apache/MySQL are no longer used.
2. Double-click **`start.bat`**.

It checks your tools, installs packages, creates the SQLite database with demo data, builds the
interface, and opens <http://127.0.0.1:8000>.

**Demo account** (local only): `demo@kusina.test` / `Password123`

> If `start.bat` says the SQLite driver is off, open the `php.ini` it names and remove the `;`
> in front of `extension=pdo_sqlite` and `extension=sqlite3`.

## Manual setup (any OS)

```bash
composer install
cp .env.example .env          # Windows: copy .env.example .env
php artisan key:generate
touch database/database.sqlite  # Windows: type nul > database\database.sqlite
php artisan migrate --seed
npm install
npm run build
php artisan serve
```

While developing, run `composer run dev` to start the PHP server and Vite hot reload together.

## Tests

```bash
php artisan test        # or double-click test.bat on Windows
```

34 automated tests cover sign-up, sign-in (including "Keep me signed in" and lockout after
failed attempts), recipe create/edit/delete, ownership checks, favourites, photo uploads,
TheMealDB search/offline fallback, and security headers. Tests use an in-memory database and
never call the real internet.

---

## Features

| Area | What you can do |
| --- | --- |
| Story home page | Six full-screen chapters in the team's burger colours. As you scroll, each chapter's colour takes over the page with a circular wipe, and a real-time **3D dish (Three.js)** floats beside the text: the dish flies apart and the next chapter's dish assembles (burger → salad → spaghetti → fried chicken → chocolate cake → pizza) while it glides left, right or centre. Pause button, reduced-motion support and a flat fallback when 3D is not available. |
| Search | Looks in our database first; only if nothing is found does it search TheMealDB; if neither has it: *"No recipe found. Do you want to add this recipe?"* with a button to the add form (title pre-filled). Filter by category or source. Press <kbd>/</kbd> to jump to search. |
| Recipe page | Tick off ingredients and steps while cooking, print the recipe, open the video. |
| Surprise me | Opens a random online recipe (falls back to a saved one when offline). |
| Favourites (full CRUD) | Heart any recipe (create), see them in **My Kitchen → Favorites** filtered by name or date saved (read), add/edit a personal cooking note (update), remove (delete). |
| Your recipes | Write, edit and delete your own recipes with an uploaded photo or a photo link. Only the author can change a recipe. |
| Accounts | Register, sign in, "keep me signed in", password reset (the link is written to `storage/logs/laravel.log` in local mode). |

## Architecture

```
Browser (React pages via Inertia)
   │  JSON page props, CSRF-protected forms
   ▼
Laravel routes ── middleware: session, CSRF, auth, throttle, SecurityHeaders, Inertia
   │
   ├── MealController ........... home, browse/search, show, random, create/edit/delete
   ├── UserContentController .... My Kitchen dashboard, favourites
   ├── MediaController .......... serves uploaded photos (no storage:link needed)
   ├── Auth\* ................... register, login (rate-limited), password reset
   │
   ├── RecipeRequest (validation)   MealPolicy (who may edit/delete)
   ├── MealDBService ............ TheMealDB client: TLS on, timeouts, retries, caching
   ▼
SQLite (database/database.sqlite)
   Users ─┬─< Meals ─┬─< Meal_Ingredients
          │          └─< Meal_Steps
          └─< User_Favorites >─ Meals
```

### Project structure (main parts)

```
app/Http/Controllers/       MealController, UserContentController, MediaController, Auth/
app/Http/Middleware/        SecurityHeaders, HandleInertiaRequests
app/Http/Requests/          RecipeRequest
app/Policies/               MealPolicy
app/Services/               MealDBService
database/migrations/        Users, Meals, User_Favorites, Meal_Ingredients, Meal_Steps
resources/js/Components/    Button, Field, RecipeCard, FavoriteButton, ConfirmDialog, FlashToast …
resources/js/Layouts/       AppLayout, GuestLayout
resources/js/Pages/         Welcome, Dashboard, Recipes/{Index,Show,Form}, Auth/*, Error
tests/Feature, tests/Unit   Automated tests
docs/                       SDLC, security (SSDLC) and HCI/accessibility notes, change log
start.bat                   One-click setup and start for Windows
```

## Documentation

- [docs/TECHNICAL.md](docs/TECHNICAL.md): technical implementation, challenges faced and solutions
- [docs/CHANGES.md](docs/CHANGES.md): every bug that was fixed and what changed
- [docs/SDLC.md](docs/SDLC.md): requirements, design, testing and deployment
- [docs/SECURITY.md](docs/SECURITY.md): threat model and security controls (SSDLC / OWASP)
- [docs/HCI-ACCESSIBILITY.md](docs/HCI-ACCESSIBILITY.md): usability heuristics and WCAG 2.2 AA checklist

## Credits

Online recipes and photos: [TheMealDB](https://www.themealdb.com) (free test API key `1`).
Recipe-card layout pattern adapted from the 21st.dev "Product Card" component.
