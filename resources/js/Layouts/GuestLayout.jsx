import { Head, Link, usePage } from '@inertiajs/react';
import FlashToast from '@/Components/FlashToast';
import Icon from '@/Components/Icon';
import route from '@/route';

/** Centered card used by the sign-in / sign-up / password pages. */
export default function GuestLayout({ title, intro, children }) {
    const { appName } = usePage().props;

    return (
        <div
            className="bg-eased flex min-h-svh flex-col items-center justify-center px-4 py-10"
            style={{ '--from': '#fff1e6', '--to': '#fffaf3', '--angle': '180deg' }}
        >
            <Head title={title} />
            <FlashToast />

            <Link href={route('home')} className="mb-6 flex items-center gap-2 rounded-lg font-display text-2xl font-bold">
                <span className="flex size-10 items-center justify-center rounded-xl bg-brand-600 text-white">
                    <Icon name="pot" className="size-5" />
                </span>
                {appName}
            </Link>

            <main id="main" className="card w-full max-w-md p-6 sm:p-8">
                <h1 className="text-3xl font-bold">{title}</h1>
                {intro && <p className="mt-2 text-muted">{intro}</p>}
                <div className="mt-6">{children}</div>
            </main>

            <Link href={route('home')} className="mt-6 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 font-semibold text-brand-700 underline-offset-2 hover:underline">
                <Icon name="arrowLeft" className="size-4" /> Back to recipes
            </Link>
        </div>
    );
}
