import { Head, Link, router, usePage } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import Button from '@/Components/Button';
import FlashToast from '@/Components/FlashToast';
import Icon from '@/Components/Icon';
import route from '@/route';

function NavLink({ href, active, children, onClick }) {
    return (
        <Link
            href={href}
            onClick={onClick}
            aria-current={active ? 'page' : undefined}
            className={`flex min-h-11 items-center gap-2 rounded-lg px-3 font-semibold transition-colors ${
                active ? 'bg-brand-50 text-brand-700' : 'text-ink hover:bg-brand-50'
            }`}
        >
            {children}
        </Link>
    );
}

/**
 * Shared page frame: skip link, header with navigation (desktop + mobile
 * menu), main landmark, footer and the toast region. After each Inertia
 * page change, keyboard focus moves to <main> so screen-reader users hear
 * the new page instead of staying on the old link.
 */
export default function AppLayout({ title, children }) {
    const { auth, appName } = usePage().props;
    const { url } = usePage();
    const [menuOpen, setMenuOpen] = useState(false);
    const mainRef = useRef(null);

    useEffect(() => {
        let first = true;
        return router.on('navigate', () => {
            setMenuOpen(false);
            if (first) {
                first = false;
                return;
            }
            mainRef.current?.focus({ preventScroll: true });
        });
    }, []);

    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);

    const path = url.split('?')[0];
    const is = (prefix) => (prefix === '/' ? path === '/' : path === prefix || path.startsWith(prefix + '/'));

    const links = [
        { href: route('home'), label: 'Home', active: is('/') },
        { href: route('recipes.index'), label: 'Browse recipes', active: is('/recipes') && !is('/recipes/create') },
        ...(auth.user
            ? [
                  { href: route('dashboard'), label: 'My Kitchen', active: is('/dashboard') },
                  { href: route('recipes.create'), label: 'New recipe', active: is('/recipes/create') },
              ]
            : []),
    ];

    const logout = () => router.post(route('logout'));

    return (
        <div className="flex min-h-screen flex-col">
            {title && <Head title={title} />}

            <a
                href="#main"
                className="sr-only z-[60] rounded-lg bg-ink px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
            >
                Skip to main content
            </a>

            <header className="sticky top-0 z-40 border-b border-line bg-cream/95 backdrop-blur supports-[backdrop-filter]:bg-cream/85">
                <div className="container-page flex h-16 items-center justify-between gap-4">
                    <Link href={route('home')} className="flex items-center gap-2 rounded-lg font-display text-xl font-bold text-ink">
                        <span className="flex size-9 items-center justify-center rounded-xl bg-brand-600 text-white">
                            <Icon name="pot" className="size-5" />
                        </span>
                        {appName}
                    </Link>

                    <nav aria-label="Main" className="hidden md:block">
                        <ul className="flex items-center gap-1">
                            {links.map((l) => (
                                <li key={l.href}>
                                    <NavLink href={l.href} active={l.active}>
                                        {l.label}
                                    </NavLink>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    <div className="hidden items-center gap-2 md:flex">
                        {auth.user ? (
                            <>
                                <span className="max-w-40 truncate text-sm text-muted" title={auth.user.email}>
                                    Hi, <span className="font-semibold text-ink">{auth.user.name}</span>
                                </span>
                                <Button variant="ghost" size="sm" onClick={logout}>
                                    <Icon name="logout" className="size-4" /> Sign out
                                </Button>
                            </>
                        ) : (
                            <>
                                <Button href={route('login')} variant="ghost" size="sm">
                                    Sign in
                                </Button>
                                <Button href={route('register')} size="sm">
                                    Create account
                                </Button>
                            </>
                        )}
                    </div>

                    <button
                        type="button"
                        className="flex size-11 items-center justify-center rounded-lg hover:bg-brand-50 md:hidden"
                        aria-expanded={menuOpen}
                        aria-controls="mobile-menu"
                        onClick={() => setMenuOpen((o) => !o)}
                    >
                        <Icon name={menuOpen ? 'close' : 'menu'} />
                        <span className="sr-only">{menuOpen ? 'Close menu' : 'Open menu'}</span>
                    </button>
                </div>

                <div id="mobile-menu" hidden={!menuOpen} className="border-t border-line bg-cream md:hidden">
                    <nav aria-label="Main (mobile)" className="container-page py-3">
                        <ul className="flex flex-col gap-1">
                            {links.map((l) => (
                                <li key={l.href}>
                                    <NavLink href={l.href} active={l.active}>
                                        {l.label}
                                    </NavLink>
                                </li>
                            ))}
                        </ul>
                        <div className="mt-3 border-t border-line pt-3">
                            {auth.user ? (
                                <Button variant="secondary" className="w-full" onClick={logout}>
                                    <Icon name="logout" className="size-4" /> Sign out ({auth.user.name})
                                </Button>
                            ) : (
                                <div className="grid grid-cols-2 gap-2">
                                    <Button href={route('login')} variant="secondary">
                                        Sign in
                                    </Button>
                                    <Button href={route('register')}>Create account</Button>
                                </div>
                            )}
                        </div>
                    </nav>
                </div>
            </header>

            <FlashToast />

            <main id="main" ref={mainRef} tabIndex={-1} className="flex-1 focus:outline-none">
                {/* Soft page transition on every Inertia navigation (skipped with "reduce motion"). */}
                <motion.div key={path} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: 'easeOut' }}>
                    {children}
                </motion.div>
            </main>

            <footer className="mt-16 border-t border-line bg-paper">
                <div className="container-page py-8 text-center text-sm text-muted">
                    <p>
                        © {new Date().getFullYear()} {appName}. Online recipes courtesy of{' '}
                        <a
                            href="https://www.themealdb.com"
                            className="font-semibold text-brand-700 underline underline-offset-2"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            TheMealDB
                            <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                        .
                    </p>
                </div>
            </footer>
        </div>
    );
}
