# HCI and accessibility

Target: **WCAG 2.2 level AA**, plus Nielsen's 10 usability heuristics.

## Nielsen's heuristics: where each one shows up

| Heuristic | In this app |
| --- | --- |
| 1. Visibility of system status | Top progress bar on every page change; buttons say "Saving…", "Searching…"; upload progress bar; toast after every save/delete; result counts on search. |
| 2. Match with the real world | Cooking words ("What you'll need", "My Kitchen"); ingredients written amount-first; categories match TheMealDB. |
| 3. User control and freedom | Cancel on every form; Esc closes dialogs and the mobile menu; un-favourite with one tap; "Clear filters". |
| 4. Consistency and standards | One `Button`, `Field` and `RecipeCard` component everywhere; same header/footer on all pages; standard icons with text labels. |
| 5. Error prevention | Delete asks for confirmation (Cancel is focused first); unsaved-changes warning; file type/size checked before upload; live password rules. |
| 6. Recognition rather than recall | Category chips and dropdowns instead of typing; breadcrumbs; current page highlighted in navigation; a chapter rail on the home page shows which chapter (dish) you are on. |
| 7. Flexibility and efficiency | <kbd>/</kbd> jumps to search; <kbd>Enter</kbd> adds the next ingredient; <kbd>Ctrl</kbd>+<kbd>Enter</kbd> adds the next step; arrow keys switch tabs. |
| 8. Aesthetic and minimalist design | Bold poster type and one colour per chapter on the home page; calm layout on working pages (browse, forms, My Kitchen); one main action per screen. |
| 9. Help users recover from errors | Error summary at the top of the form linking to each field; plain-language messages that say how to fix it; friendly 403/404/429/500 pages. |
| 10. Help and documentation | Hints under fields, empty states that say what to do next, README for setup. |

## WCAG 2.2 AA checklist

| Criterion | How it is met |
| --- | --- |
| 1.1.1 Non-text content | Recipe photos have alt text on the recipe page; card photos use `alt=""` because the title is right next to them; icons are `aria-hidden` and icon-only buttons have labels. |
| 1.3.1 Info and relationships | Real `<label>`s, `<fieldset>/<legend>` for groups, landmarks (`header`, `nav`, `main`, `footer`), heading order h1 → h2 → h3, lists for grids. |
| 1.3.5 Identify input purpose | `autocomplete` on name, e-mail and password fields. |
| 1.4.3 Contrast (minimum) | All text pairs ≥ 4.5:1 (see the token table in `resources/css/app.css`). |
| 1.4.4 / 1.4.10 Resize and reflow | rem-based sizes; layouts reflow to one column at 320 px without horizontal scrolling. |
| 1.4.3 on the story page | Every chapter colour was paired with ink or white text that passes AA (ink on bun 6.8:1, ink on lettuce 6.3:1, white on tomato 5.3:1, ink on cheese 7.9:1, white on patty 6.7:1). The 3D dish never sits behind text; on phones the text sits on a tinted panel. |
| 1.4.11 Non-text contrast | Input borders use `#8a7d71` (≥ 3:1 on white); focus ring 3 px brand colour. |
| 2.1.1 Keyboard | Everything works by keyboard: cards (one link each), favourite toggles, tabs, dialogs, list editor. |
| 2.2.2 Pause, stop, hide | The floating 3D dish has a visible **Pause animation** button (bottom left) that stops all automatic movement. |
| 2.3.3 Animation from interactions | Animations respect "Reduce motion" (`MotionConfig reducedMotion="user"` and a CSS media query). With it on, the colour changes without the wipe and the 3D dishes stop spinning, swap without flying apart, and move without animation. |
| 2.4.1 Bypass blocks | "Skip to main content" link on every page. |
| 2.4.2 Page titled | Each page sets a unique title, e.g. "Chicken Adobo · Kusina Recipes". |
| 2.4.3 Focus order | After each page change, focus moves to `<main>`; dialogs move focus inside and return it on close. |
| 2.4.7 / 2.4.11 Focus visible / not obscured | Visible 3 px outline on every control, recoloured per chapter (ink or white) so it stays visible on every background; `scroll-padding-top` keeps focus clear of the sticky header. |
| 2.5.3 Label in name | Visible text is part of each accessible name (e.g. "Save Chicken Adobo to favorites"). |
| 2.5.8 Target size (minimum) | Buttons, links in menus, chips and checkboxes are at least 44 × 44 px. |
| 3.1.1 Language of page | `<html lang="en">`. |
| 3.2.2 On input | Changing a filter updates results but never moves focus or opens a new page unexpectedly. |
| 3.3.1 / 3.3.3 Error identification and suggestion | Field errors in text with an icon, linked with `aria-describedby`, `aria-invalid` set; messages say how to fix the problem. |
| 3.3.2 Labels or instructions | Every field has a visible label; required fields say "(required)"; hints give examples. |
| 3.3.7 Redundant entry | Edit form is pre-filled with the existing recipe. |
| 3.3.8 Accessible authentication | Password managers and paste are allowed; show/hide password toggle; no puzzles. |
| 4.1.2 Name, role, value | Native elements first; `aria-pressed` on toggles, `aria-expanded` on the menu, WAI-ARIA tabs pattern in My Kitchen. |
| 4.1.3 Status messages | Toasts and search counts use `role="status"`/`aria-live`; errors use `role="alert"`. |

## How to check it yourself

1. Unplug the mouse and use only <kbd>Tab</kbd>, <kbd>Shift</kbd>+<kbd>Tab</kbd>, <kbd>Enter</kbd>, <kbd>Space</kbd>, arrows and <kbd>Esc</kbd>.
2. Zoom the browser to 200 % and to a 320 px wide window.
3. Turn on Windows Narrator (<kbd>Ctrl</kbd>+<kbd>Win</kbd>+<kbd>Enter</kbd>) and listen to the recipe page.
4. Run Lighthouse (Chrome DevTools → Lighthouse → Accessibility).
