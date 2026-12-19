import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import Button from '@/Components/Button';
import EmptyState from '@/Components/EmptyState';
import Icon from '@/Components/Icon';
import RecipeGrid from '@/Components/RecipeGrid';
import AppLayout from '@/Layouts/AppLayout';
import route from '@/route';

const sources = [
    ['all', 'Everywhere'],
    ['community', 'Community'],
    ['online', 'TheMealDB'],
];

export default function Index({ filters, categories, localResults = [], onlineResults = [], onlineUnavailable = false, searchedOnline = false, favoriteIds = [] }) {
    const [q, setQ] = useState(filters.q ?? '');
    const [category, setCategory] = useState(filters.category ?? '');
    const [source, setSource] = useState(filters.source ?? 'all');
    const [searching, setSearching] = useState(false);
    const searchRef = useRef(null);

    // Press "/" anywhere to jump to the search box (power-user shortcut).
    useEffect(() => {
        const onKey = (e) => {
            const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
            if (e.key === '/' && !typing) {
                e.preventDefault();
                searchRef.current?.focus();
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);

    const apply = (next = {}) => {
        const params = { q: q.trim(), category, source, ...next };
        Object.keys(params).forEach((k) => (!params[k] || (k === 'source' && params[k] === 'all')) && delete params[k]);

        router.get(route('recipes.index'), params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            onStart: () => setSearching(true),
            onFinish: () => setSearching(false),
        });
    };

    const clear = () => {
        setQ('');
        setCategory('');
        setSource('all');
        router.get(route('recipes.index'));
    };

    const hasQuery = Boolean(filters.q || filters.category);
    const total = localResults.length + onlineResults.length;

    let summary = 'Showing the newest recipes.';
    const what = [filters.q && `“${filters.q}”`, filters.category].filter(Boolean).join(' in ');
    if (hasQuery) {
        summary = total ? `${total} recipe${total === 1 ? '' : 's'} found for ${what}.` : `No recipes found for ${what}.`;
    }

    return (
        <AppLayout title={filters.q ? `Search: ${filters.q}` : 'Browse recipes'}>
            <div className="border-b border-line bg-paper">
                <div className="container-page py-8">
                    <p className="font-semibold text-patty">Into the cooking jungle</p>
                    <h1 className="text-3xl font-bold sm:text-4xl">Find your next dish</h1>
                    <p className="mt-1 max-w-2xl text-muted">
                        We look in our own kitchen first. If nothing is there, we search TheMealDB’s jungle of world recipes for you.
                        Tip: press <kbd className="rounded border border-line-strong bg-cream px-1.5 font-mono text-sm">/</kbd> to jump to search.
                    </p>

                    <form
                        role="search"
                        aria-label="Recipes"
                        onSubmit={(e) => {
                            e.preventDefault();
                            apply();
                        }}
                        className="mt-6 grid gap-3 md:grid-cols-[1fr_14rem_auto]"
                    >
                        <div>
                            <label htmlFor="q" className="sr-only">
                                Recipe name
                            </label>
                            <div className="relative">
                                <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted" />
                                <input
                                    ref={searchRef}
                                    id="q"
                                    type="search"
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Search by recipe name"
                                    className="input pl-10"
                                    maxLength={60}
                                    autoComplete="off"
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="category" className="sr-only">
                                Category
                            </label>
                            <select
                                id="category"
                                value={category}
                                onChange={(e) => {
                                    setCategory(e.target.value);
                                    apply({ category: e.target.value });
                                }}
                                className="input"
                            >
                                <option value="">All categories</option>
                                {categories.map((c) => (
                                    <option key={c} value={c}>
                                        {c}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <Button type="submit" loading={searching} loadingText="Searching…">
                            Search
                        </Button>

                        <fieldset className="md:col-span-3">
                            <legend className="mb-2 text-sm font-semibold text-muted">Show recipes from</legend>
                            <div className="flex flex-wrap gap-2">
                                {sources.map(([value, label]) => (
                                    <label
                                        key={value}
                                        className={`chip min-h-11 cursor-pointer px-4 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-patty ${
                                            // The chosen source is filled in, not just outlined, so it stands out (tip: highlights stick out).
                                            source === value ? 'border-brand-600 bg-brand-600 font-semibold text-white shadow-md' : 'hover:border-line-strong'
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="source"
                                            value={value}
                                            checked={source === value}
                                            onChange={() => {
                                                setSource(value);
                                                apply({ source: value });
                                            }}
                                            className="sr-only"
                                        />
                                        {source === value && <Icon name="check" className="size-4" />}
                                        {label}
                                    </label>
                                ))}
                                {(hasQuery || source !== 'all') && (
                                    <button type="button" onClick={clear} className="min-h-11 rounded-lg px-3 font-semibold text-brand-700 hover:underline">
                                        Clear filters
                                    </button>
                                )}
                            </div>
                        </fieldset>
                    </form>
                </div>
            </div>

            <div className="container-page py-8">
                <p className="mb-6 font-semibold" role="status" aria-live="polite">
                    {searching ? 'Searching…' : summary}
                </p>

                {onlineUnavailable && (
                    <div role="alert" className="mb-6 flex flex-wrap items-start gap-3 rounded-xl border-2 border-brand-600 bg-brand-50 p-4 text-ink sm:flex-nowrap">
                        <Icon name="alert" className="mt-0.5 size-5 shrink-0 text-brand-700" />
                        <p className="flex-1">
                            <strong>TheMealDB could not be reached.</strong> You are seeing community recipes only. Check your
                            internet connection, then try again.
                        </p>
                        <Button variant="secondary" size="sm" onClick={() => apply()} loading={searching} loadingText="Trying…">
                            Try again
                        </Button>
                    </div>
                )}

                {localResults.length > 0 && (
                    <section aria-labelledby="local-title" className="mb-12">
                        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                            <h2 id="local-title" className="text-2xl font-bold">
                                {hasQuery ? 'Found in our kitchen' : 'Newest recipes'}{' '}
                                <span className="text-base font-normal text-muted">({localResults.length})</span>
                            </h2>
                            {hasQuery && !searchedOnline && (
                                <Button variant="secondary" size="sm" onClick={() => {
                                    setSource('online');
                                    apply({ source: 'online' });
                                }}>
                                    <Icon name="globe" className="size-4" /> Also search TheMealDB
                                </Button>
                            )}
                        </div>
                        <RecipeGrid meals={localResults} favoriteIds={favoriteIds} />
                    </section>
                )}

                {onlineResults.length > 0 && (
                    <section aria-labelledby="online-title">
                        <h2 id="online-title" className="text-2xl font-bold">
                            Found in the recipe jungle (TheMealDB) <span className="text-base font-normal text-muted">({onlineResults.length})</span>
                        </h2>
                        <p className="mb-4 mt-1 text-sm text-muted">
                            {source === 'online'
                                ? 'Only TheMealDB results, because you picked that filter. '
                                : localResults.length
                                  ? ''
                                  : `Nothing in our kitchen matched ${what || 'your search'}, so these come from TheMealDB. `}
                            Save one to add it to our kitchen.
                        </p>
                        <RecipeGrid meals={onlineResults} favoriteIds={favoriteIds} />
                    </section>
                )}

                {total === 0 && hasQuery && filters.q && !onlineUnavailable && (
                    <EmptyState
                        icon="pot"
                        title="No recipe found"
                        action={
                            <div className="flex flex-wrap justify-center gap-3">
                                <Button href={`${route('recipes.create')}?title=${encodeURIComponent(filters.q)}`}>
                                    <Icon name="plus" /> Yes, add “{filters.q}”
                                </Button>
                                <Button variant="secondary" onClick={clear}>
                                    Clear search
                                </Button>
                            </div>
                        }
                    >
                        Neither our kitchen nor TheMealDB has “{filters.q}”. Do you want to add this recipe and be the first to share it?
                    </EmptyState>
                )}

                {total === 0 && !(hasQuery && filters.q && !onlineUnavailable) && (
                    <EmptyState
                        icon="search"
                        title={hasQuery ? 'Nothing matched' : 'No recipes yet'}
                        action={
                            <div className="flex flex-wrap justify-center gap-3">
                                {hasQuery && (
                                    <Button variant="secondary" onClick={clear}>
                                        Clear filters
                                    </Button>
                                )}
                                <Button href={route('recipes.random')}>
                                    <Icon name="dice" /> Surprise me
                                </Button>
                            </div>
                        }
                    >
                        {hasQuery
                            ? 'Try a shorter word (e.g. “chicken” instead of “chicken curry”), or choose another category.'
                            : 'Search for a dish above to explore TheMealDB.'}
                    </EmptyState>
                )}
            </div>
        </AppLayout>
    );
}
