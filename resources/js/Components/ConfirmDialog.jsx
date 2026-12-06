import { useEffect, useId, useRef } from 'react';
import Button from './Button';

/**
 * Accessible confirmation built on the native <dialog> element:
 * focus moves into it, Esc closes it, the page behind is inert, and focus
 * returns to the button that opened it. Replaces window.confirm().
 * The safe choice (Cancel) gets focus first to prevent accidents.
 */
export default function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel = 'Delete',
    cancelLabel = 'Cancel',
    onConfirm,
    onCancel,
    processing = false,
    tone = 'danger',
}) {
    const ref = useRef(null);
    const cancelRef = useRef(null);
    const titleId = useId();
    const descId = useId();

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;

        if (open && !dialog.open) {
            dialog.showModal();
            cancelRef.current?.focus();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    return (
        <dialog
            ref={ref}
            aria-labelledby={titleId}
            aria-describedby={descId}
            onCancel={(e) => {
                e.preventDefault();
                if (!processing) onCancel();
            }}
            onClick={(e) => {
                // Click on the backdrop closes the dialog.
                if (e.target === ref.current && !processing) onCancel();
            }}
            className="m-auto w-[min(92vw,28rem)] rounded-2xl border border-line bg-paper p-0 text-ink shadow-2xl backdrop:bg-ink/50"
        >
            <div className="p-6">
                <h2 id={titleId} className="text-xl font-bold">
                    {title}
                </h2>
                <p id={descId} className="mt-2 text-muted">
                    {description}
                </p>
                <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <Button ref={cancelRef} variant="secondary" onClick={onCancel} disabled={processing}>
                        {cancelLabel}
                    </Button>
                    <Button
                        variant={tone === 'danger' ? 'danger' : 'primary'}
                        onClick={onConfirm}
                        loading={processing}
                        loadingText="Working…"
                    >
                        {confirmLabel}
                    </Button>
                </div>
            </div>
        </dialog>
    );
}
