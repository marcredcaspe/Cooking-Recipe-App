import { Link, router, useForm } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import Button from '@/Components/Button';
import Field from '@/Components/Field';
import Icon from '@/Components/Icon';
import AppLayout from '@/Layouts/AppLayout';
import route from '@/route';

const MAX_PHOTO_MB = 2;

/**
 * Editable list of text rows (ingredients or steps).
 * Enter in the last row adds a new row and moves focus to it; every row
 * has its own label and remove button, so it works fully by keyboard.
 */
function ListEditor({ legend, hint, itemLabel, items, onChange, errors, errorPrefix, multiline = false, placeholder, addLabel }) {
    const refs = useRef([]);
    const [focusIndex, setFocusIndex] = useState(null);
    const listError = errors[errorPrefix];

    useEffect(() => {
        if (focusIndex !== null) {
            refs.current[focusIndex]?.focus();
            setFocusIndex(null);
        }
    }, [focusIndex, items.length]);

    const update = (i, value) => onChange(items.map((it, idx) => (idx === i ? value : it)));
    const add = (at = items.length) => {
        const next = [...items];
        next.splice(at, 0, '');
        onChange(next);
        setFocusIndex(at);
    };
    const remove = (i) => {
        const next = items.filter((_, idx) => idx !== i);
        onChange(next.length ? next : ['']);
        setFocusIndex(Math.max(0, i - 1));
    };
    const move = (i, dir) => {
        const j = i + dir;
        if (j < 0 || j >= items.length) return;
        const next = [...items];
        [next[i], next[j]] = [next[j], next[i]];
        onChange(next);
        setFocusIndex(j);
    };

    const Control = multiline ? 'textarea' : 'input';

    return (
        <fieldset aria-describedby={`${errorPrefix}-hint`}>
            <legend className="text-xl font-bold">{legend}</legend>
            <p id={`${errorPrefix}-hint`} className="mt-1 text-sm text-muted">
                {hint}
            </p>
            {listError && (
                <p id={`${errorPrefix}-error`} className="mt-2 flex items-center gap-1.5 text-sm font-medium text-danger-700">
                    <Icon name="alert" className="size-4" /> {listError}
                </p>
            )}

            <ol className="mt-4 space-y-3">
                {items.map((value, i) => {
                    const id = `${errorPrefix}-${i}`;
                    const err = errors[`${errorPrefix}.${i}`];
                    return (
                        <li key={i} className="flex items-start gap-2">
                            <span className="mt-2.5 w-7 shrink-0 text-right font-bold text-muted" aria-hidden="true">
                                {i + 1}.
                            </span>
                            <div className="flex-1">
                                <label htmlFor={id} className="sr-only">
                                    {itemLabel} {i + 1}
                                </label>
                                <Control
                                    id={id}
                                    ref={(el) => (refs.current[i] = el)}
                                    value={value}
                                    rows={multiline ? 2 : undefined}
                                    maxLength={multiline ? 2000 : 255}
                                    placeholder={i === 0 ? placeholder : undefined}
                                    onChange={(e) => update(i, e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey && (!multiline || e.ctrlKey || e.metaKey)) {
                                            e.preventDefault();
                                            add(i + 1);
                                        }
                                    }}
                                    aria-invalid={err || (listError && !value.trim()) ? true : undefined}
                                    aria-describedby={err ? `${id}-error` : undefined}
                                    className={`input ${multiline ? 'min-h-20 resize-y' : ''}`}
                                />
                                {err && (
                                    <p id={`${id}-error`} className="mt-1 text-sm font-medium text-danger-700">
                                        {err}
                                    </p>
                                )}
                            </div>
                            <div className="flex shrink-0">
                                <button
                                    type="button"
                                    onClick={() => move(i, -1)}
                                    disabled={i === 0}
                                    className="hidden size-11 items-center justify-center rounded-lg text-muted hover:bg-brand-50 disabled:opacity-30 sm:flex"
                                    aria-label={`Move ${itemLabel.toLowerCase()} ${i + 1} up`}
                                >
                                    <Icon name="arrowLeft" className="size-4 rotate-90" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => remove(i)}
                                    disabled={items.length === 1 && !value}
                                    className="flex size-11 items-center justify-center rounded-lg text-muted hover:bg-danger-50 hover:text-danger-700 disabled:opacity-30"
                                    aria-label={`Remove ${itemLabel.toLowerCase()} ${i + 1}`}
                                >
                                    <Icon name="trash" className="size-4" />
                                </button>
                            </div>
                        </li>
                    );
                })}
            </ol>

            <Button variant="secondary" size="sm" className="mt-3 ml-9" onClick={() => add()} disabled={items.length >= 50}>
                <Icon name="plus" className="size-4" /> {addLabel}
            </Button>
        </fieldset>
    );
}

export default function Form({ meal, categories, suggestedTitle = '' }) {
    const editing = Boolean(meal);
    const initialLink = editing && meal.thumbnail_is_link ? meal.thumbnail_url : '';

    const form = useForm({
        title: meal?.title ?? suggestedTitle,
        category: meal?.category ?? '',
        area: meal?.area ?? '',
        youtube_url: meal?.youtube_url ?? '',
        thumbnail: null,
        thumbnail_url: initialLink,
        remove_thumbnail: false,
        ingredients: meal?.ingredients?.length ? meal.ingredients.map((i) => i.ingredient) : [''],
        steps: meal?.steps?.length ? meal.steps.map((s) => s.step_description) : [''],
    });
    const { data, setData, errors, processing, isDirty } = form;

    const [photoMode, setPhotoMode] = useState(initialLink ? 'link' : 'upload');
    const [photoError, setPhotoError] = useState(null);
    const fileRef = useRef(null);
    const summaryRef = useRef(null);
    const submitted = useRef(false);

    const preview = useMemo(() => {
        if (data.thumbnail instanceof File) return URL.createObjectURL(data.thumbnail);
        if (photoMode === 'link' && /^https?:\/\//i.test(data.thumbnail_url)) return data.thumbnail_url;
        if (editing && !data.remove_thumbnail && photoMode === 'upload') return meal.thumbnail_url;
        return null;
    }, [data.thumbnail, data.thumbnail_url, data.remove_thumbnail, photoMode]);

    useEffect(() => () => preview?.startsWith('blob:') && URL.revokeObjectURL(preview), [preview]);

    // Warn before leaving with unsaved changes (error prevention).
    useEffect(() => {
        const beforeUnload = (e) => {
            if (isDirty && !submitted.current) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        const removeRouterGuard = router.on('before', (event) => {
            const method = event.detail.visit.method;
            if (isDirty && !submitted.current && method === 'get') {
                return window.confirm('You have unsaved changes. Leave this page and lose them?');
            }
        });
        window.addEventListener('beforeunload', beforeUnload);
        return () => {
            window.removeEventListener('beforeunload', beforeUnload);
            removeRouterGuard();
        };
    }, [isDirty]);

    // After a failed submit, move focus to the error summary (WCAG 3.3.1).
    const errorList = Object.entries(errors);
    useEffect(() => {
        if (errorList.length) summaryRef.current?.focus();
    }, [errors]);

    const pickFile = (file) => {
        setPhotoError(null);
        if (!file) return setData('thumbnail', null);
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            setPhotoError('Choose a JPG, PNG or WebP image.');
            fileRef.current.value = '';
            return;
        }
        if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
            setPhotoError(`That photo is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is ${MAX_PHOTO_MB} MB.`);
            fileRef.current.value = '';
            return;
        }
        setData((d) => ({ ...d, thumbnail: file, remove_thumbnail: false }));
    };

    const submit = (e) => {
        e.preventDefault();
        submitted.current = true;

        const url = editing ? route('recipes.update', meal.meal_id) : route('recipes.store');

        form.transform((d) => ({
            ...d,
            thumbnail: photoMode === 'upload' ? d.thumbnail : null,
            thumbnail_url: photoMode === 'link' ? d.thumbnail_url : '',
            ...(editing ? { _method: 'put' } : {}),
        }));

        form.post(url, {
            forceFormData: true,
            preserveScroll: true,
            onError: () => (submitted.current = false),
        });
    };

    const fieldId = (key) => {
        const [name, index] = key.split('.');
        if (index !== undefined) return `${name}-${index}`;
        return { title: 'title', category: 'category', area: 'area', youtube_url: 'youtube_url', thumbnail: 'thumbnail', thumbnail_url: 'thumbnail_url', ingredients: 'ingredients-0', steps: 'steps-0' }[name];
    };

    return (
        <AppLayout title={editing ? `Edit ${meal.title}` : 'New recipe'}>
            <div className="container-page max-w-3xl py-8">
                <Link
                    href={editing ? route('recipes.show', meal.meal_id) : route('dashboard')}
                    className="inline-flex min-h-11 items-center gap-1 rounded-lg font-semibold text-brand-700 hover:underline"
                >
                    <Icon name="arrowLeft" className="size-4" /> {editing ? 'Back to recipe' : 'Back to My Kitchen'}
                </Link>

                <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{editing ? 'Edit recipe' : 'Share a new recipe'}</h1>
                <p className="mt-1 text-muted">
                    Fields marked <span className="font-semibold">(required)</span> must be filled in. Everything else is optional.
                </p>

                {errorList.length > 0 && (
                    <div ref={summaryRef} tabIndex={-1} role="alert" aria-labelledby="error-summary-title" className="mt-6 rounded-xl border-2 border-danger-700 bg-danger-50 p-4">
                        <h2 id="error-summary-title" className="flex items-center gap-2 text-lg font-bold text-danger-700">
                            <Icon name="alert" /> Please fix {errorList.length === 1 ? 'this problem' : `these ${errorList.length} problems`}
                        </h2>
                        <ul className="mt-2 list-disc space-y-1 pl-6">
                            {errorList.map(([key, msg]) => (
                                <li key={key}>
                                    <a href={`#${fieldId(key)}`} className="font-medium text-danger-700 underline">
                                        {msg}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                <form onSubmit={submit} noValidate className="mt-8 space-y-10">
                    <section className="card space-y-6 p-6" aria-labelledby="basics-title">
                        <h2 id="basics-title" className="text-xl font-bold">
                            The basics
                        </h2>

                        <Field id="title" label="Recipe name" required error={errors.title} hint="For example: Lola’s Chicken Adobo">
                            {(a) => (
                                <input
                                    {...a}
                                    value={data.title}
                                    onChange={(e) => setData('title', e.target.value)}
                                    className="input"
                                    maxLength={100}
                                    autoComplete="off"
                                />
                            )}
                        </Field>

                        <div className="grid gap-6 sm:grid-cols-2">
                            <Field id="category" label="Category" error={errors.category}>
                                {(a) => (
                                    <select {...a} value={data.category} onChange={(e) => setData('category', e.target.value)} className="input">
                                        <option value="">Choose a category</option>
                                        {categories.map((c) => (
                                            <option key={c} value={c}>
                                                {c}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </Field>

                            <Field id="area" label="Cuisine" hint="For example: Filipino" error={errors.area}>
                                {(a) => (
                                    <input {...a} value={data.area} onChange={(e) => setData('area', e.target.value)} className="input" maxLength={50} />
                                )}
                            </Field>
                        </div>
                    </section>

                    <section className="card space-y-4 p-6" aria-labelledby="photo-title">
                        <h2 id="photo-title" className="text-xl font-bold">
                            Photo
                        </h2>

                        <fieldset>
                            <legend className="sr-only">How do you want to add a photo?</legend>
                            <div className="inline-flex rounded-xl border border-line-strong p-1">
                                {[
                                    ['upload', 'Upload a photo'],
                                    ['link', 'Use a web link'],
                                ].map(([value, label]) => (
                                    <label
                                        key={value}
                                        className={`flex min-h-11 cursor-pointer items-center rounded-lg px-4 font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand-600 ${
                                            photoMode === value ? 'bg-brand-600 text-white' : 'text-ink hover:bg-brand-50'
                                        }`}
                                    >
                                        <input type="radio" name="photo-mode" className="sr-only" checked={photoMode === value} onChange={() => setPhotoMode(value)} />
                                        {label}
                                    </label>
                                ))}
                            </div>
                        </fieldset>

                        <div className="grid gap-6 sm:grid-cols-[1fr_12rem] sm:items-start">
                            {photoMode === 'upload' ? (
                                <Field id="thumbnail" label="Photo file" hint={`JPG, PNG or WebP, up to ${MAX_PHOTO_MB} MB.`} error={photoError || errors.thumbnail}>
                                    {(a) => (
                                        <input
                                            {...a}
                                            ref={fileRef}
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            onChange={(e) => pickFile(e.target.files?.[0])}
                                            className="block w-full text-sm text-muted file:mr-4 file:min-h-11 file:cursor-pointer file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:font-semibold file:text-brand-700 hover:file:bg-brand-100"
                                        />
                                    )}
                                </Field>
                            ) : (
                                <Field id="thumbnail_url" label="Photo link" hint="Paste an address that starts with https://" error={errors.thumbnail_url}>
                                    {(a) => (
                                        <input
                                            {...a}
                                            type="url"
                                            inputMode="url"
                                            value={data.thumbnail_url}
                                            onChange={(e) => setData('thumbnail_url', e.target.value)}
                                            className="input"
                                            placeholder="https://"
                                            maxLength={255}
                                        />
                                    )}
                                </Field>
                            )}

                            <div>
                                <p className="mb-1.5 text-sm font-semibold text-muted" id="preview-label">
                                    Preview
                                </p>
                                <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-dashed border-line-strong bg-cream" aria-labelledby="preview-label">
                                    {preview ? (
                                        <img src={preview} alt="Preview of the selected photo" className="size-full object-cover" />
                                    ) : (
                                        <span className="flex flex-col items-center gap-1 text-sm text-muted">
                                            <Icon name="image" className="size-8" /> No photo
                                        </span>
                                    )}
                                </div>
                                {editing && meal.thumbnail_url && photoMode === 'upload' && !(data.thumbnail instanceof File) && (
                                    <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                                        <input
                                            type="checkbox"
                                            checked={data.remove_thumbnail}
                                            onChange={(e) => setData('remove_thumbnail', e.target.checked)}
                                            className="size-5 accent-brand-600"
                                        />
                                        Remove current photo
                                    </label>
                                )}
                            </div>
                        </div>
                    </section>

                    <section className="card p-6">
                        <ListEditor
                            legend="Ingredients (required)"
                            hint="One ingredient per box, with the amount first. Press Enter to add the next one."
                            itemLabel="Ingredient"
                            placeholder="e.g. 2 cloves garlic, minced"
                            addLabel="Add ingredient"
                            items={data.ingredients}
                            onChange={(v) => setData('ingredients', v)}
                            errors={errors}
                            errorPrefix="ingredients"
                        />
                    </section>

                    <section className="card p-6">
                        <ListEditor
                            legend="Steps (required)"
                            hint="Describe one step per box, in order. Press Ctrl + Enter to add the next step."
                            itemLabel="Step"
                            placeholder="e.g. Sauté the garlic until golden."
                            addLabel="Add step"
                            multiline
                            items={data.steps}
                            onChange={(v) => setData('steps', v)}
                            errors={errors}
                            errorPrefix="steps"
                        />
                    </section>

                    <section className="card p-6">
                        <Field id="youtube_url" label="Video link" hint="Optional YouTube link that shows how to cook it." error={errors.youtube_url}>
                            {(a) => (
                                <input
                                    {...a}
                                    type="url"
                                    inputMode="url"
                                    value={data.youtube_url}
                                    onChange={(e) => setData('youtube_url', e.target.value)}
                                    className="input"
                                    placeholder="https://www.youtube.com/watch?v=…"
                                    maxLength={255}
                                />
                            )}
                        </Field>
                    </section>

                    {form.progress && (
                        <div>
                            <label htmlFor="upload-progress" className="text-sm font-semibold text-muted">
                                Uploading photo…
                            </label>
                            <progress id="upload-progress" value={form.progress.percentage} max="100" className="mt-1 w-full accent-brand-600">
                                {form.progress.percentage}%
                            </progress>
                        </div>
                    )}

                    <div className="flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:justify-end">
                        <Button href={editing ? route('recipes.show', meal.meal_id) : route('dashboard')} variant="secondary">
                            Cancel
                        </Button>
                        <Button type="submit" size="lg" loading={processing} loadingText={editing ? 'Saving…' : 'Publishing…'}>
                            <Icon name="check" /> {editing ? 'Save changes' : 'Publish recipe'}
                        </Button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
