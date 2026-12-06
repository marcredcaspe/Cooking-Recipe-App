import { useState } from 'react';
import Icon from './Icon';

/** Password box with a show/hide toggle (reduces typing errors, WCAG 3.3). */
export default function PasswordInput({ className = '', ...props }) {
    const [visible, setVisible] = useState(false);

    return (
        <div className="relative">
            <input {...props} type={visible ? 'text' : 'password'} className={`input pr-14 ${className}`} />
            <button
                type="button"
                onClick={() => setVisible((v) => !v)}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-muted hover:text-ink"
                aria-label={visible ? 'Hide password' : 'Show password'}
                aria-pressed={visible}
            >
                <Icon name={visible ? 'eyeOff' : 'eye'} />
            </button>
        </div>
    );
}
