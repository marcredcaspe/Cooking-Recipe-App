# Software development life cycle

Model used: **iterative waterfall**. Each phase has an output that the next phase builds on; the
audit → fix → test loop was repeated until all tests passed.

## 1. Planning

- **Goal:** a recipe app that people can actually run and use: no XAMPP, no crashes, secure, accessible.
- **Scope in:** browse/search, recipe page, random recipe, favourites, write/edit/delete own recipes, accounts.
- **Scope out:** comments, ratings, meal planning, social login, native mobile app.
- **Constraints:** IT 110 final project; must run on a Windows laptop; free external API (TheMealDB).

## 2. Requirements

### Functional

| ID | Requirement |
| --- | --- |
| FR-1 | Visitors can search recipes by name: database first, then TheMealDB; if neither has it, offer to add the recipe. |
| FR-2 | Visitors can filter by category and by source. |
| FR-3 | Visitors can open a recipe and see photo, ingredients, steps, category, cuisine, author and video link. |
| FR-4 | Visitors can open a random recipe. |
| FR-5 | People can register, sign in, stay signed in, sign out and reset a password. |
| FR-6 | Signed-in cooks can save favourites, add/edit a personal note on each, remove them, and filter them by name and date saved. |
| FR-7 | Signed-in cooks can create recipes with a photo (upload or link), ingredients and steps. |
| FR-8 | Only the author can edit or delete their own recipe. |

### Non-functional

| ID | Requirement | How it is verified |
| --- | --- | --- |
| NFR-1 | Runs on Windows without XAMPP | `start.bat`; SQLite |
| NFR-2 | Pages respond in < 10 s even if TheMealDB is down | HTTP timeouts; `test_search_still_works_when_the_api_is_down` |
| NFR-3 | WCAG 2.2 AA | Checklist in `HCI-ACCESSIBILITY.md`; Lighthouse |
| NFR-4 | OWASP Top 10 addressed | `SECURITY.md`; security tests |
| NFR-5 | Works on phones (≥ 320 px) and desktops | Responsive layout, manual check |

## 3. Design

- **Architecture:** Laravel MVC on the server, React pages delivered through Inertia (no separate API to secure).
- **Data model (ERD):**

```
Users (id PK, name, email UQ, password, remember_token, timestamps)
  1 ──< Meals (meal_id PK, title, thumbnail, source API|USER, category, area,
               youtube_url, source_url, user_id FK→Users, timestamps)
            1 ──< Meal_Ingredients (id PK, meal_id FK, position, ingredient)
            1 ──< Meal_Steps       (id PK, meal_id FK, step_number, step_description)
Users >──< Meals through User_Favorites (id PK, user_id FK, meal_id FK, note, created_at, UQ(user_id, meal_id))
```

- **UI design:** low-fidelity layout → design tokens (`resources/css/app.css`) → reusable components
  (`resources/js/Components`). Recipe card pattern adapted from 21st.dev's Product Card.

## 4. Implementation

- Server: `MealController`, `UserContentController`, `MediaController`, `Auth\*`, `RecipeRequest`, `MealPolicy`, `MealDBService`, `SecurityHeaders`.
- Client: pages in `resources/js/Pages`, shared components and layouts.
- Coding rules: validate on the server, authorise with policies, no secrets in code, small components.

## 5. Testing

| Level | Tool | What |
| --- | --- | --- |
| Unit | PHPUnit | Instruction-to-steps parser, ingredient builder |
| Feature / integration | PHPUnit + Laravel HTTP tests + `Http::fake()` | Auth, recipes CRUD, policy, favourites, uploads, search, offline fallback, headers |
| Manual / usability | Browser, keyboard only, Narrator, Lighthouse | HCI checklist |

Run: `php artisan test` or double-click `test.bat` (34 tests).

## 6. Deployment

- Local/demo: `start.bat` (Windows) or the manual steps in the README.
- Production: follow the checklist in `SECURITY.md`.

## 7. Maintenance

- Keep dependencies updated (`composer update`, `npm update`), then run the tests.
- Check `storage/logs/laravel.log` for `TheMealDB unreachable` warnings.
- Back up the SQLite file and the uploaded photos.
