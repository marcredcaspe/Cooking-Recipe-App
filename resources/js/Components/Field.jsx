import { useId } from 'react';
import Icon from './Icon';

/**
 * Label + control + hint + error, wired together for assistive tech:
 * the label is a real <label>, and hint/error are linked with
 * aria-describedby; the control gets aria-invalid when there is an error.
 */
export default function Field({ id: idProp, label, hint, error, required = false, children, className = '', labelHidden = false }) {
    const autoId = useId();
    const id = idProp ?? autoId;
    const hintId = hint ? `${id}-hint` : undefined;
    const errorId = error ? `${id}-error` : undefined;
    const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

    return (
        <div className={className}>
            <label htmlFor={id} className={labelHidden ? 'sr-only' : 'mb-1.5 block font-semibold text-ink'}>
                {label}
                {required && (
                    <span className="ml-1 font-normal text-muted">
                        (required)
                    </span>
                )}
            </label>
            {hint && (
                <p id={hintId} className="mb-1.5 text-sm text-muted">
                    {hint}
                </p>
            )}
            {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined, required })}
            {error && (
                <p id={errorId} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-danger-700">
                    <Icon name="alert" className="mt-0.5 size-4" />
                    <span>{error}</span>
                </p>
            )}
        </div>
    );
}
