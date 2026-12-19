import { useState } from 'react';
import Icon from './Icon';

// Each tile stays inside one colour family (tomato, lettuce, bun) and uses
// an eased gradient (.bg-eased in app.css) so there is no visible band.
const tones = [
    ['#ffdcc2', '#fff1e6'], // brand-100 → brand-50
    ['#e9f3df', '#f1f6dc'], // → leaf-50
    ['#fbe7c6', '#fffaf3'], // → cream
    ['#ffe3d3', '#fffaf3'], // tomato tint → cream (was an off-hue rose)
];

/**
 * Recipe photo with a friendly fallback when there is no picture or it
 * fails to load. `alt=""` is used on cards because the title is already
 * read out next to it (avoids reading the name twice).
 */
export default function RecipeImage({ src, alt = '', title = '', className = '', loading = 'lazy' }) {
    const [failed, setFailed] = useState(false);

    if (!src || failed) {
        const [from, to] = tones[(title.charCodeAt(0) || 0) % tones.length];

        return (
            <div
                className={`bg-eased flex items-center justify-center ${className}`}
                style={{ '--from': from, '--to': to }}
                role={alt ? 'img' : undefined}
                aria-label={alt || undefined}
                aria-hidden={alt ? undefined : true}
            >
                <span className="flex flex-col items-center gap-1 text-brand-700/80">
                    <Icon name="pot" className="size-10" />
                    <span className="font-display text-3xl font-bold">{title.charAt(0) || '?'}</span>
                </span>
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            loading={loading}
            decoding="async"
            onError={() => setFailed(true)}
            className={`object-cover ${className}`}
        />
    );
}
