import { useState } from 'react';
import Icon from './Icon';

const tones = ['from-brand-100 to-brand-50', 'from-[#e9f3df] to-leaf-50', 'from-[#fbe7c6] to-cream', 'from-[#f6dede] to-danger-50'];

/**
 * Recipe photo with a friendly fallback when there is no picture or it
 * fails to load. `alt=""` is used on cards because the title is already
 * read out next to it (avoids reading the name twice).
 */
export default function RecipeImage({ src, alt = '', title = '', className = '', loading = 'lazy' }) {
    const [failed, setFailed] = useState(false);

    if (!src || failed) {
        const tone = tones[(title.charCodeAt(0) || 0) % tones.length];

        return (
            <div
                className={`flex items-center justify-center bg-gradient-to-br ${tone} ${className}`}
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
