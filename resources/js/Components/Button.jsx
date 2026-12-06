import { Link } from '@inertiajs/react';
import { forwardRef } from 'react';

const base =
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 select-none';

const variants = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-800 shadow-sm',
    secondary: 'border border-line-strong bg-paper text-ink hover:bg-brand-50',
    ghost: 'text-ink hover:bg-brand-50',
    danger: 'bg-danger-700 text-white hover:bg-[#912018]',
    'danger-outline': 'border border-danger-700 bg-paper text-danger-700 hover:bg-danger-50',
};

// Every size keeps a touch target of at least 44 x 44 px (WCAG 2.5.8).
const sizes = {
    sm: 'min-h-11 px-3 text-sm',
    md: 'min-h-11 px-4 text-base',
    lg: 'min-h-12 px-6 text-lg',
};

export function buttonClasses({ variant = 'primary', size = 'md', className = '' } = {}) {
    return `${base} ${variants[variant]} ${sizes[size]} ${className}`;
}

function Spinner() {
    return (
        <svg className="size-4 animate-spin" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" fill="none" opacity=".25" />
            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
    );
}

/**
 * One button for the whole app. Pass `href` to get an Inertia link that
 * looks like a button. `loading` disables it and tells screen readers it is busy.
 */
const Button = forwardRef(function Button(
    { href, variant = 'primary', size = 'md', className = '', loading = false, loadingText, children, type = 'button', disabled = false, ...props },
    ref,
) {
    const classes = buttonClasses({ variant, size, className });

    if (href) {
        return (
            <Link ref={ref} href={href} className={classes} {...props}>
                {children}
            </Link>
        );
    }

    return (
        <button
            {...props}
            ref={ref}
            type={type}
            className={classes}
            disabled={loading || disabled}
            aria-busy={loading || undefined}
        >
            {loading && <Spinner />}
            {loading && loadingText ? loadingText : children}
        </button>
    );
});

export default Button;
