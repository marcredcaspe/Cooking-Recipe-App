import { Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import Button from '@/Components/Button';
import ConfirmDialog from '@/Components/ConfirmDialog';
import FavoriteButton from '@/Components/FavoriteButton';
import Icon from '@/Components/Icon';
import RecipeImage from '@/Components/RecipeImage';
import AppLayout from '@/Layouts/AppLayout';
import route from '@/route';

const hostOf = (url) => {
    try {
        return new URL(url).hostname.replace(/^www\./, '');
    } catch {
        return url;
    }
};

/** Personal note on a saved recipe: the "update" part of favourites CRUD. */
function FavoriteNote({ mealId, note }) {
    const form = useForm({ note: note ?? '' });

    const save = (e) => {
        e.preventDefault();
        form.patch(route('favorites.update', mealId), { preserveScroll: true });
    };

    return (
        <form onSubmit={save} className="no-print mt-6 rounded-xl border border-cheese/60 bg-[#fff6e0] p-4">
            <label htmlFor="favorite-note" className="font-semibold">
                Your cooking note <span className="font-normal text-muted">(only you can see this)</span>
            </label>
            <textarea
                id="favorite-note"
                value={form.data.note}
                onChange={(e) => form.setData('note', e.target.value)}
                maxLength={1000}
                rows={3}
                placeholder="e.g. Use less salt. Lola adds calamansi at the end."
                aria-invalid={form.errors.note ? true : undefined}
                aria-describedby={form.errors.note ? 'favorite-note-error' : undefined}
                className="input mt-2 resize-y"
            />
            {form.errors.note && (
                <p id="favorite-note-error" className="mt-1 text-sm font-medium text-danger-700">
                    {form.errors.note}
                </p>
            )}
            <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-sm text-muted">{form.data.note.length}/1000</span>
                <Button type="submit" size="sm" variant="secondary" loading={form.processing} loadingText="Saving…" disabled={!form.isDirty}>
                    Save note
                </Button>
            </div>
        </form>
    );
}

export default function Show({ auth, meal, isFavorite = false, favoriteNote = null, can = {} }) {
    const [confirming, setConfirming] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [checked, setChecked] = useState(() => new Set());
    const [doneSteps, setDoneSteps] = useState(() => new Set());

    const toggle = (setter) => (key) =>
        setter((prev) => {
            const next = new Set(prev);
            next.has(key) ? next.delete(key) : next.add(key);
            return next;
        });

    const destroy = () => {
        setDeleting(true);
        router.delete(route('recipes.destroy', meal.meal_id), {
            onFinish: () => {
                setDeleting(false);
                setConfirming(false);
            },
        });
    };

    const ingredients = meal.ingredients ?? [];
    const steps = meal.steps ?? [];
    const isCommunity = meal.source === 'USER';

    return (
        <AppLayout title={meal.title}>
            <article className="container-page py-8">
                <nav aria-label="Breadcrumb" className="no-print mb-6 text-sm">
                    <ol className="flex flex-wrap items-center gap-1 text-muted">
                        <li>
                            <Link href={route('home')} className="rounded font-semibold text-brand-700 hover:underline">
                                Home
                            </Link>
                        </li>
                        <li aria-hidden="true">/</li>
                        <li>
                            <Link href={route('recipes.index')} className="rounded font-semibold text-brand-700 hover:underline">
                                Recipes
                            </Link>
                        </li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" className="truncate">
                            {meal.title}
                        </li>
                    </ol>
                </nav>

                <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-start">
                    <div className="overflow-hidden rounded-2xl border border-line bg-brand-50 shadow-lg">
                        <RecipeImage
                            src={meal.thumbnail_url}
                            alt={meal.thumbnail_url ? `Photo of ${meal.title}` : ''}
                            title={meal.title}
                            loading="eager"
                            className="aspect-[4/3] w-full"
                        />
                    </div>

                    <div>
                        <div className="flex flex-wrap gap-2 text-sm font-semibold">
                            {meal.category && <span className="rounded-full bg-brand-50 px-3 py-1 text-brand-700">{meal.category}</span>}
                            {meal.area && <span className="rounded-full bg-leaf-50 px-3 py-1 text-leaf-700">{meal.area}</span>}
                            <span className="rounded-full border border-line bg-paper px-3 py-1 text-muted">
                                {isCommunity ? 'Community recipe' : 'From TheMealDB'}
                            </span>
                        </div>

                        <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">{meal.title}</h1>

                        {meal.creator?.name && (
                            <p className="mt-2 flex items-center gap-1.5 text-muted">
                                <Icon name="user" className="size-4" /> Shared by <span className="font-semibold text-ink">{meal.creator.name}</span>
                            </p>
                        )}

                        <dl className="mt-6 grid grid-cols-2 gap-3">
                            <div className="card p-4">
                                <dt className="text-sm text-muted">Ingredients</dt>
                                <dd className="text-2xl font-bold">{ingredients.length}</dd>
                            </div>
                            <div className="card p-4">
                                <dt className="text-sm text-muted">Steps</dt>
                                <dd className="text-2xl font-bold">{steps.length}</dd>
                            </div>
                        </dl>

                        {/* One row of actions: Save stretches, Print and Watch video stay together and never
                            break their labels, so no button is left alone on a second line. */}
                        <div className="no-print mt-6 flex flex-wrap gap-3">
                            <FavoriteButton mealId={meal.meal_id} title={meal.title} initial={isFavorite} variant="full" className="flex-1 basis-48 whitespace-nowrap" />
                            <div className="flex gap-3">
                                <Button variant="secondary" onClick={() => window.print()} className="whitespace-nowrap">
                                    <Icon name="printer" /> Print
                                </Button>
                                {meal.youtube_url && (
                                    <a
                                        href={meal.youtube_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-xl border border-line-strong bg-paper px-4 font-semibold hover:bg-brand-50"
                                    >
                                        <Icon name="play" /> Watch video
                                        <span className="sr-only">(opens YouTube in a new tab)</span>
                                        <Icon name="external" className="size-4 text-muted" />
                                    </a>
                                )}
                            </div>
                        </div>

                        {auth.user && isFavorite && <FavoriteNote key={favoriteNote ?? ''} mealId={meal.meal_id} note={favoriteNote} />}

                        {(can.update || can.delete) && (
                            <div className="no-print mt-6 rounded-xl border border-line bg-paper p-4">
                                <p className="text-sm font-semibold text-muted">You wrote this recipe</p>
                                <div className="mt-3 flex flex-wrap gap-3">
                                    {can.update && (
                                        <Button href={route('recipes.edit', meal.meal_id)} variant="secondary">
                                            <Icon name="edit" /> Edit recipe
                                        </Button>
                                    )}
                                    {can.delete && (
                                        <Button variant="danger-outline" onClick={() => setConfirming(true)}>
                                            <Icon name="trash" /> Delete
                                        </Button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1.6fr]">
                    <section aria-labelledby="ingredients-title">
                        <h2 id="ingredients-title" className="text-2xl font-bold">
                            What you’ll need
                        </h2>
                        <p className="mt-1 text-sm text-muted">Tick items off as you gather them.</p>
                        {ingredients.length ? (
                            <ul className="mt-4 space-y-1">
                                {ingredients.map((item, i) => {
                                    const key = item.id ?? i;
                                    const done = checked.has(key);
                                    return (
                                        <li key={key}>
                                            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg px-2 py-2 hover:bg-brand-50">
                                                <input
                                                    type="checkbox"
                                                    checked={done}
                                                    onChange={() => toggle(setChecked)(key)}
                                                    className="mt-1 size-5 accent-brand-600"
                                                />
                                                <span className={done ? 'text-muted line-through' : ''}>{item.ingredient}</span>
                                            </label>
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : (
                            <p className="mt-4 text-muted">No ingredients listed.</p>
                        )}
                    </section>

                    <section aria-labelledby="steps-title">
                        <h2 id="steps-title" className="text-2xl font-bold">
                            How it comes together
                        </h2>
                        <p className="mt-1 text-sm text-muted">Select a step to mark it as done.</p>
                        {steps.length ? (
                            <ol className="mt-4 space-y-3">
                                {steps.map((step) => {
                                    const done = doneSteps.has(step.step_number);
                                    return (
                                        <li key={step.step_number}>
                                            <button
                                                type="button"
                                                onClick={() => toggle(setDoneSteps)(step.step_number)}
                                                aria-pressed={done}
                                                className={`flex w-full items-start gap-4 rounded-xl border p-4 text-left transition-colors ${
                                                    done ? 'border-leaf-700/40 bg-leaf-50' : 'border-line bg-paper hover:border-brand-600'
                                                }`}
                                            >
                                                <span
                                                    className={`flex size-9 shrink-0 items-center justify-center rounded-full font-bold ${
                                                        done ? 'bg-leaf-700 text-white' : 'bg-brand-600 text-white'
                                                    }`}
                                                    aria-hidden="true"
                                                >
                                                    {done ? <Icon name="check" className="size-4" /> : step.step_number}
                                                </span>
                                                <span className={`pt-1 leading-relaxed ${done ? 'text-muted' : ''}`}>
                                                    <span className="sr-only">Step {step.step_number}: </span>
                                                    {step.step_description}
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ol>
                        ) : (
                            <p className="mt-4 text-muted">No steps listed.</p>
                        )}

                        {meal.source_url && (
                            <p className="mt-6 text-sm text-muted">
                                Original source:{' '}
                                <a href={meal.source_url} target="_blank" rel="noopener noreferrer nofollow" className="break-all font-semibold text-brand-700 underline">
                                    {hostOf(meal.source_url)}
                                    <span className="sr-only"> (opens in a new tab)</span>
                                </a>
                            </p>
                        )}
                    </section>
                </div>
            </article>

            <ConfirmDialog
                open={confirming}
                title={`Delete “${meal.title}”?`}
                description="This removes the recipe, its photo and everyone’s saved copy. You cannot undo this."
                confirmLabel="Delete recipe"
                processing={deleting}
                onCancel={() => setConfirming(false)}
                onConfirm={destroy}
            />
        </AppLayout>
    );
}
