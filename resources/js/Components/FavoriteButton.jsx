import { router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import route from '@/route';
import Icon from './Icon';

/**
 * Toggle a recipe in/out of favourites. Updates instantly (optimistic UI)
 * and rolls back if the server says no. Guests are sent to sign in.
 * Uses aria-pressed so screen readers announce "Save, toggle button, pressed".
 */
export default function FavoriteButton({ mealId, title, initial = false, variant = 'icon', className = '' }) {
    const { auth } = usePage().props;
    const [saved, setSaved] = useState(initial);
    const [busy, setBusy] = useState(false);

    useEffect(() => setSaved(initial), [initial]);

    const toggle = (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (!auth.user) {
            router.visit(route('login'));
            return;
        }
        if (busy) return;

        const next = !saved;
        setSaved(next);
        setBusy(true);

        const options = {
            preserveScroll: true,
            preserveState: true,
            onError: () => setSaved(!next),
            onFinish: () => setBusy(false),
        };

        next
            ? router.post(route('favorites.store', mealId), {}, options)
            : router.delete(route('favorites.destroy', mealId), options);
    };

    const label = saved ? `Remove ${title} from favorites` : `Save ${title} to favorites`;

    if (variant === 'full') {
        return (
            <button
                type="button"
                onClick={toggle}
                aria-pressed={saved}
                aria-busy={busy || undefined}
                className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 font-semibold transition-colors ${
                    saved
                        ? 'border-brand-600 bg-brand-600 text-white hover:bg-brand-700'
                        : 'border-line-strong bg-paper text-ink hover:bg-brand-50'
                } ${className}`}
            >
                <Icon name="heart" filled={saved} />
                {saved ? 'Saved to favorites' : 'Save to favorites'}
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={toggle}
            aria-pressed={saved}
            aria-label={label}
            title={saved ? 'Remove from favorites' : 'Save to favorites'}
            className={`relative z-10 flex size-11 items-center justify-center rounded-full bg-paper/95 shadow-md transition-colors hover:bg-paper ${
                saved ? 'text-brand-600' : 'text-ink'
            } ${className}`}
        >
            <Icon name="heart" filled={saved} className="size-5" />
        </button>
    );
}
