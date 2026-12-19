import { router } from '@inertiajs/react';
import { useRef, useState } from 'react';
import Button from '@/Components/Button';
import EmptyState from '@/Components/EmptyState';
import Icon from '@/Components/Icon';
import RecipeGrid from '@/Components/RecipeGrid';
import AppLayout from '@/Layouts/AppLayout';
import route from '@/route';

const savedOptions = [
    ['', 'Any time'],
    ['today', 'Today'],
    ['week', 'This week'],
    ['month', 'This month'],
    ['year', 'This year'],
];

/**
 * "My Kitchen": the signed-in cook's own recipes and favourites.
 * Uses the WAI-ARIA tabs pattern (arrow keys move between tabs).
 */
export default function Dashboard({ auth, filters, myRecipes = [], favorites = [], favoriteIds = [], stats }) {
    const [tab, setTab] = useState(filters.tab ?? 'recipes');
    const [q, setQ] = useState(filters.q ?? '');
    const [saved, setSaved] = useState(filters.saved ?? '');
    const tabRefs = useRef({});

    const tabs = [
        { key: 'recipes', label: 'My recipes', count: stats.recipes },
        { key: 'favorites', label: 'Favorites', count: stats.favorites },
    ];

    const reload = (next = {}) => {
        const params = { tab, q: q.trim(), saved, ...next };
        Object.keys(params).forEach((k) => !params[k] && delete params[k]);
        router.get(route('dashboard'), params, { preserveState: true, preserveScroll: true, replace: true });
    };

    const selectTab = (key) => {
        setTab(key);
        tabRefs.current[key]?.focus();
        window.history.replaceState(window.history.state, '', `${route('dashboard')}?tab=${key}`);
    };

    const onTabKey = (e) => {
        const i = tabs.findIndex((t) => t.key === tab);
        let next = null;
        if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === 'Home') next = tabs[0];
        if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) {
            e.preventDefault();
            selectTab(next.key);
        }
    };

    const filtering = Boolean(filters.q || filters.saved);

    return (
        <AppLayout title="My Kitchen">
            <div className="border-b border-line bg-paper">
                <div className="container-page flex flex-col gap-6 py-8 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="font-semibold text-brand-700">Welcome back, {auth.user.name}</p>
                        <h1 className="text-3xl font-bold sm:text-4xl">My Kitchen</h1>
                        <p className="mt-1 text-muted">Your recipes and the dishes you saved, all in one place.</p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Button href={route('recipes.random')} variant="secondary">
                            <Icon name="dice" /> Surprise me
                        </Button>
                        <Button href={route('recipes.create')}>
                            <Icon name="plus" /> New recipe
                        </Button>
                    </div>
                </div>
            </div>

            <div className="container-page py-8">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div role="tablist" aria-label="My Kitchen sections" className="inline-flex rounded-xl border border-line-strong bg-paper p-1">
                        {tabs.map((t) => (
                            <button
                                key={t.key}
                                ref={(el) => (tabRefs.current[t.key] = el)}
                                role="tab"
                                id={`tab-${t.key}`}
                                aria-selected={tab === t.key}
                                aria-controls={`panel-${t.key}`}
                                tabIndex={tab === t.key ? 0 : -1}
                                onClick={() => selectTab(t.key)}
                                onKeyDown={onTabKey}
                                className={`flex min-h-11 items-center gap-2 rounded-lg px-4 font-semibold transition-colors ${
                                    tab === t.key ? 'bg-brand-600 text-white' : 'text-ink hover:bg-brand-50'
                                }`}
                            >
                                {t.label}
                                <span className={`rounded-full px-2 text-sm ${tab === t.key ? 'bg-white/20' : 'bg-cream text-muted'}`}>{t.count}</span>
                            </button>
                        ))}
                    </div>

                    <form
                        role="search"
                        aria-label="Filter My Kitchen"
                        onSubmit={(e) => {
                            e.preventDefault();
                            reload();
                        }}
                        className="flex flex-col gap-2 sm:flex-row"
                    >
                        <label htmlFor="kitchen-q" className="sr-only">
                            Filter by recipe name
                        </label>
                        <input
                            id="kitchen-q"
                            type="search"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Filter by name"
                            className="input sm:w-56"
                            maxLength={60}
                        />
                        <label htmlFor="kitchen-saved" className="sr-only">
                            Favorites saved
                        </label>
                        <select
                            id="kitchen-saved"
                            value={saved}
                            onChange={(e) => {
                                setSaved(e.target.value);
                                reload({ saved: e.target.value, tab: 'favorites' });
                                setTab('favorites');
                            }}
                            className="input sm:w-44"
                        >
                            {savedOptions.map(([v, l]) => (
                                <option key={v} value={v}>
                                    {v ? `Saved ${l.toLowerCase()}` : 'Saved any time'}
                                </option>
                            ))}
                        </select>
                        <Button type="submit" variant="secondary">
                            <Icon name="search" className="size-4" /> Filter
                        </Button>
                        {filtering && (
                            <Button
                                variant="ghost"
                                onClick={() => {
                                    setQ('');
                                    setSaved('');
                                    reload({ q: '', saved: '' });
                                }}
                            >
                                Clear
                            </Button>
                        )}
                    </form>
                </div>

                <div id="panel-recipes" role="tabpanel" aria-labelledby="tab-recipes" hidden={tab !== 'recipes'} tabIndex={0} className="mt-8 rounded-xl">
                    {myRecipes.length ? (
                        <RecipeGrid
                            meals={myRecipes}
                            favoriteIds={favoriteIds}
                            headingLevel={2}
                            renderFooter={(meal) => (
                                <div className="flex items-center justify-between gap-2 text-sm text-muted">
                                    <span>
                                        {meal.ingredients_count} ingredients · {meal.steps_count} steps · {meal.favorites_count} saves
                                    </span>
                                    <Button href={route('recipes.edit', meal.meal_id)} variant="ghost" size="sm" aria-label={`Edit ${meal.title}`}>
                                        <Icon name="edit" className="size-4" /> Edit
                                    </Button>
                                </div>
                            )}
                        />
                    ) : (
                        <EmptyState
                            title={filtering ? 'No recipes match that filter' : 'You have not shared a recipe yet'}
                            action={<Button href={route('recipes.create')}><Icon name="plus" /> Write your first recipe</Button>}
                        >
                            {filtering ? 'Try another name or clear the filter.' : 'Write down a dish you love. You can add a photo, ingredients and steps.'}
                        </EmptyState>
                    )}
                </div>

                <div id="panel-favorites" role="tabpanel" aria-labelledby="tab-favorites" hidden={tab !== 'favorites'} tabIndex={0} className="mt-8 rounded-xl">
                    {favorites.length ? (
                        <RecipeGrid
                            meals={favorites}
                            favoriteIds={favoriteIds}
                            headingLevel={2}
                            renderFooter={(meal) => (
                                <div className="space-y-1 text-sm">
                                    {meal.note && (
                                        <figure className="rounded-lg bg-[#fff6e0] px-3 py-1.5 text-ink">
                                            <figcaption className="font-semibold">Your note</figcaption>
                                            {/* The opening quote mark hangs outside the text (.hang-quote in app.css). */}
                                            <blockquote className="hang-quote line-clamp-2 font-display text-base">“{meal.note}”</blockquote>
                                        </figure>
                                    )}
                                    {meal.saved_at && (
                                        <p className="text-muted">
                                            Saved{' '}
                                            <time dateTime={meal.saved_at}>
                                                {new Date(meal.saved_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                                            </time>
                                        </p>
                                    )}
                                </div>
                            )}
                        />
                    ) : (
                        <EmptyState
                            icon="heart"
                            title={filtering ? 'No favorites match that filter' : 'No favorites yet'}
                            action={<Button href={route('recipes.index')}><Icon name="search" /> Find recipes</Button>}
                        >
                            {filtering
                                ? 'Try another name or time range, or clear the filter.'
                                : 'Tap the heart on any recipe to save it here.'}
                        </EmptyState>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
