import { usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

const styles = {
    success: { box: 'border-leaf-700 bg-leaf-50 text-leaf-700', icon: 'check', title: 'Done' },
    error: { box: 'border-danger-700 bg-danger-50 text-danger-700', icon: 'alert', title: 'Something went wrong' },
    info: { box: 'border-info-700 bg-info-50 text-info-700', icon: 'info', title: 'Note' },
};

/**
 * Shows the server's flash message. Status messages are announced by
 * screen readers without moving focus (WCAG 4.1.3). Errors stay until
 * dismissed; other messages hide after 6 s, paused while hovered/focused.
 */
export default function FlashToast() {
    const { flash } = usePage().props;
    const [message, setMessage] = useState(null);
    const [paused, setPaused] = useState(false);
    const timer = useRef();

    useEffect(() => {
        if (flash?.id) setMessage(flash);
    }, [flash?.id]);

    useEffect(() => {
        clearTimeout(timer.current);
        if (message && message.type !== 'error' && !paused) {
            timer.current = setTimeout(() => setMessage(null), 6000);
        }
        return () => clearTimeout(timer.current);
    }, [message, paused]);

    const style = styles[message?.type] ?? styles.info;

    return (
        <div
            className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4"
            role={message?.type === 'error' ? 'alert' : 'status'}
            aria-live={message?.type === 'error' ? 'assertive' : 'polite'}
        >
            <AnimatePresence>
                {message && (
                    <motion.div
                        key={message.id}
                        initial={{ opacity: 0, y: -12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        onMouseEnter={() => setPaused(true)}
                        onMouseLeave={() => setPaused(false)}
                        onFocus={() => setPaused(true)}
                        onBlur={() => setPaused(false)}
                        className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border-l-4 px-4 py-3 shadow-lg ${style.box}`}
                    >
                        <Icon name={style.icon} className="mt-0.5 size-5" />
                        <p className="flex-1 text-sm font-medium text-ink">
                            <span className="sr-only">{style.title}: </span>
                            {message.text}
                        </p>
                        <button
                            type="button"
                            onClick={() => setMessage(null)}
                            className="-m-2 flex size-11 items-center justify-center rounded-lg text-ink hover:bg-black/5"
                            aria-label="Dismiss message"
                        >
                            <Icon name="close" className="size-4" />
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
