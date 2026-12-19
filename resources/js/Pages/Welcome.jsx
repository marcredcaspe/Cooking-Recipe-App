import { Link, router } from '@inertiajs/react';
import { motion, useReducedMotion } from 'framer-motion';
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '@/Components/Icon';
import RecipeImage from '@/Components/RecipeImage';
import BurgerFallback from '@/Components/Story/BurgerFallback';
import ColorStage from '@/Components/Story/ColorStage';
import AppLayout from '@/Layouts/AppLayout';
import route from '@/route';

// Three.js is only downloaded on this page, after the text is already usable.
const Food3D = lazy(() => import('@/Components/Story/Food3D'));

/*
 * Narrative: "Adventure through the cooking jungle: food tastes better when shared."
 * Each chapter has its own colour (from the team's burger palette) and its
 * own iconic dish. Scrolling into a chapter makes its colour take over the
 * page; the floating 3D dish flies apart and the chapter's dish assembles
 * on the side the text leaves free (left, right or centre).
 *
 * Contrast (WCAG 2.2 AA): ink on bun 6.8:1, ink on lettuce 6.3:1,
 * white on tomato 5.3:1, ink on cheese 7.9:1, white on patty 6.7:1,
 * ink on cream 15:1.
 */
const CHAPTERS = [
    { id: 'burger', dish: 'Burger', color: '#ee8a05', theme: 'dark', align: 'left' },
    { id: 'salad', dish: 'Garden salad', color: '#92a61f', theme: 'dark', align: 'right' },
    { id: 'pasta', dish: 'Spaghetti', color: '#d02500', theme: 'light', align: 'left' },
    { id: 'chicken', dish: 'Fried chicken', color: '#f19e00', theme: 'dark', align: 'center' },
    { id: 'cake', dish: 'Chocolate cake', color: '#8b4a32', theme: 'light', align: 'right' },
    { id: 'pizza', dish: 'Pizza to share', color: '#fff1dc', theme: 'dark', align: 'center' },
];

const themes = {
    dark: {
        text: 'text-ink',
        focus: '#1f1a17',
        primary: 'bg-ink text-white hover:bg-black',
        secondary: 'border-2 border-ink text-ink hover:bg-ink/10',
        chip: 'border-2 border-ink/80 bg-white/60 text-ink hover:bg-white',
    },
    light: {
        text: 'text-white',
        focus: '#ffffff',
        primary: 'bg-white text-ink hover:bg-cream',
        secondary: 'border-2 border-white text-white hover:bg-white/15',
        chip: 'border-2 border-white/80 text-white hover:bg-white/15',
    },
};

/* The pause button sits on the dish's side so it never covers the text. */
const pausePosition = {
    left: 'md:bottom-6 md:right-6 md:top-auto',
    right: 'md:bottom-6 md:left-6 md:right-auto md:top-auto',
    center: 'md:right-6 md:top-20',
};

/** Where the dish sits on screen, used as the starting point of the colour wipe. */
function originFor(align) {
    if (typeof window !== 'undefined' && window.innerWidth < 768) return '50% 24%';
    return { left: '74% 52%', right: '26% 52%', center: '50% 34%' }[align];
}

class SceneBoundary extends Component {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    componentDidCatch() {
        this.props.onFail?.();
    }
    render() {
        return this.state.failed ? null : this.props.children;
    }
}

function ActionLink({ href, theme, variant = 'primary', children, ...props }) {
    return (
        <Link
            href={href}
            className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-bold transition-colors ${themes[theme][variant]}`}
            {...props}
        >
            {children}
        </Link>
    );
}

/**
 * One full-height chapter. Text goes on one side, the other side is left
 * empty for the dish. On phones, the dish sits at the top and the text
 * sits on a solid panel below it so it always stays readable.
 */
function Chapter({ chapter, index, number, eyebrow, title, intro, children, titleAs: Title = 'h2' }) {
    const theme = themes[chapter.theme];
    const center = chapter.align === 'center';

    const column = center
        ? 'md:col-span-12 md:text-center md:items-center md:pt-[40vh]'
        : chapter.align === 'left'
          ? 'md:col-span-6 md:col-start-1'
          : 'md:col-span-6 md:col-start-7';

    return (
        <section
            id={chapter.id}
            data-chapter={index}
            aria-labelledby={`${chapter.id}-title`}
            className={`relative flex min-h-[100svh] scroll-mt-16 items-center ${theme.text}`}
            style={{ '--focus': theme.focus, '--panel': chapter.color }}
        >
            <div className="container-page grid w-full grid-cols-1 gap-6 pb-16 pt-[40svh] md:grid-cols-12 md:py-24">
                <motion.div
                    className={`flex flex-col gap-5 rounded-3xl p-6 max-md:bg-[var(--panel)] max-md:shadow-xl md:p-0 ${column}`}
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false, amount: 0.35 }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                >
                    <p className="text-sm font-bold uppercase tracking-[0.12em]">
                        Chapter {number} · {eyebrow}
                    </p>
                    <Title id={`${chapter.id}-title`} className={`font-poster uppercase leading-[0.92] ${theme.text} text-[clamp(2.75rem,7.5vw,6.75rem)]`}>
                        {title}
                    </Title>
                    {intro && <p className={`max-w-xl text-lg font-medium leading-relaxed ${center ? 'md:mx-auto' : ''}`}>{intro}</p>}
                    {children}
                </motion.div>
            </div>
        </section>
    );
}

export default function Welcome({ auth, featured = [], categories = [] }) {
    const reduced = useReducedMotion() ?? false;
    const [active, setActive] = useState(0);
    const [ended, setEnded] = useState(false);
    const [paused, setPaused] = useState(false);
    const [webgl, setWebgl] = useState(true);
    const [mounted, setMounted] = useState(false);
    const [q, setQ] = useState('');
    const storyRef = useRef(null);
    const sceneState = useRef({ index: 0, align: CHAPTERS[0].align, progress: 0, visible: true, dirty: true });

    const onFail = useCallback(() => setWebgl(false), []);

    useEffect(() => setMounted(true), []);

    // Which chapter is in the middle of the screen?
    useEffect(() => {
        const sections = storyRef.current?.querySelectorAll('[data-chapter]') ?? [];
        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((e) => {
                    if (e.isIntersecting) setActive(Number(e.target.dataset.chapter));
                });
            },
            { rootMargin: '-50% 0px -50% 0px' },
        );
        sections.forEach((s) => io.observe(s));
        return () => io.disconnect();
    }, []);

    // Scroll progress through the story (adds a little scroll-linked spin),
    // and whether we have reached the footer (dish and colour step aside).
    useEffect(() => {
        let ticking = false;
        const update = () => {
            ticking = false;
            const el = storyRef.current;
            if (!el) return;
            const rect = el.getBoundingClientRect();
            const total = Math.max(1, rect.height - window.innerHeight);
            const progress = Math.min(1, Math.max(0, -rect.top / total));
            const done = rect.bottom < window.innerHeight * 0.55;

            // In centred chapters the dish sits above the text, so once that
            // chapter starts scrolling away the dish rides up with it instead
            // of sliding over the words.
            const idx = sceneState.current.index;
            let follow = 0;
            if (CHAPTERS[idx]?.align === 'center') {
                const section = el.querySelector(`[data-chapter="${idx}"]`);
                follow = Math.min(0, section.getBoundingClientRect().top) / window.innerHeight;
            }

            Object.assign(sceneState.current, { progress, follow, visible: !done, dirty: true });
            setEnded(done);
        };
        const onScroll = () => {
            if (!ticking) {
                ticking = true;
                requestAnimationFrame(update);
            }
        };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
        };
    }, []);

    useEffect(() => {
        Object.assign(sceneState.current, { index: active, align: CHAPTERS[active].align, dirty: true });
        window.dispatchEvent(new Event('scroll'));
    }, [active]);

    const chapter = CHAPTERS[active];
    const theme = themes[chapter.theme];

    const search = (e) => {
        e.preventDefault();
        router.get(route('recipes.index'), q.trim() ? { q: q.trim() } : {});
    };

    return (
        <AppLayout title="Adventure through the cooking jungle">
            {mounted &&
                createPortal(
                    <>
                        <ColorStage color={chapter.color} origin={originFor(chapter.align)} reducedMotion={reduced} hidden={ended} />

                        {webgl ? (
                            <div aria-hidden="true" className="pointer-events-none fixed inset-0" style={{ zIndex: -1 }}>
                                <SceneBoundary onFail={onFail}>
                                    <Suspense fallback={null}>
                                        <Food3D stateRef={sceneState} paused={paused} reducedMotion={reduced} onFail={onFail} />
                                    </Suspense>
                                </SceneBoundary>
                            </div>
                        ) : (
                            !ended && <BurgerFallback align={chapter.align} index={active} />
                        )}

                        {/* Chapter rail: where am I in the story? (wayfinding) */}
                        <nav
                            aria-label="Story chapters"
                            className={`fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 transition-opacity xl:block ${ended ? 'pointer-events-none opacity-0' : ''}`}
                        >
                            <ol className="flex flex-col gap-3">
                                {CHAPTERS.map((c, i) => (
                                    <li key={c.id}>
                                        <a
                                            href={`#${c.id}`}
                                            aria-current={i === active ? 'step' : undefined}
                                            className={`group flex items-center justify-end gap-2 rounded-full p-1 ${theme.text}`}
                                            style={{ '--focus': theme.focus }}
                                        >
                                            <span className={`text-sm font-bold uppercase tracking-wider transition-opacity ${i === active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'}`}>
                                                {i + 1}. {c.dish}
                                            </span>
                                            <span
                                                className={`block size-3.5 rounded-full border-2 transition-transform ${chapter.theme === 'dark' ? 'border-ink' : 'border-white'} ${i === active ? 'scale-125 ring-4 ring-current/20' : ''}`}
                                                // The current dot fills with the text colour (ink or white) so it stands out on its own
                                                // chapter colour; finished chapters keep their own colour.
                                                style={{ backgroundColor: i === active ? 'currentColor' : i < active ? c.color : 'transparent' }}
                                            />
                                        </a>
                                    </li>
                                ))}
                            </ol>
                        </nav>

                        {/* WCAG 2.2.2: anything that moves on its own can be paused. */}
                        {webgl && !reduced && !ended && (
                            <button
                                type="button"
                                onClick={() => setPaused((p) => !p)}
                                aria-pressed={paused}
                                className={`fixed right-4 top-20 z-30 inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold shadow-lg transition-[left,right] ${pausePosition[chapter.align]} ${theme.primary}`}
                                style={{ '--focus': theme.focus }}
                            >
                                <Icon name={paused ? 'play' : 'pause'} className="size-4" />
                                {paused ? 'Play animation' : 'Pause animation'}
                            </button>
                        )}
                    </>,
                    document.body,
                )}

            <div ref={storyRef}>
                {/* 1 · Top bun */}
                <Chapter
                    chapter={CHAPTERS[0]}
                    index={0}
                    number={1}
                    titleAs="h1"
                    eyebrow="The adventure begins"
                    title="Adventure through the cooking jungle"
                    intro="Food tastes better when shared. Search dishes from around the world, keep the ones you love, and add your family's recipes to the trail."
                >
                    <form onSubmit={search} role="search" className="flex max-w-xl flex-col gap-2 sm:flex-row">
                        <label htmlFor="hero-search" className="sr-only">
                            Search recipes
                        </label>
                        <div className="relative flex-1">
                            <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
                            <input
                                id="hero-search"
                                type="search"
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                placeholder="Try “adobo”, “pasta” or “cake”"
                                className="input min-h-12 rounded-full border-2 border-ink pl-11 text-lg"
                                autoComplete="off"
                                maxLength={60}
                            />
                        </div>
                        <button type="submit" className={`inline-flex min-h-12 items-center justify-center rounded-full px-6 font-bold ${themes.dark.primary}`}>
                            Start exploring
                        </button>
                    </form>
                    <a href="#salad" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full font-bold underline-offset-4 hover:underline">
                        Scroll to explore the dishes <Icon name="arrowRight" className="size-4 rotate-90" />
                    </a>
                </Chapter>

                {/* 2 · Lettuce */}
                <Chapter
                    chapter={CHAPTERS[1]}
                    index={1}
                    number={2}
                    eyebrow="Explore the jungle"
                    title="Pick a trail"
                    intro="Every category is a different path through the jungle. Choose one to see what grows there."
                >
                    <ul role="list" className="flex flex-wrap gap-2">
                        {categories.map((c) => (
                            <li key={c}>
                                <Link
                                    href={`${route('recipes.index')}?category=${encodeURIComponent(c)}`}
                                    className={`inline-flex min-h-11 items-center rounded-full px-4 font-semibold transition-colors ${themes.dark.chip}`}
                                >
                                    {c}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </Chapter>

                {/* 3 · Tomato */}
                <Chapter
                    chapter={CHAPTERS[2]}
                    index={2}
                    number={3}
                    eyebrow="Fresh finds"
                    title="Fresh from the kitchen"
                    intro="The newest recipes shared by cooks here, and the ones explorers brought back from TheMealDB."
                >
                    {featured.length > 0 ? (
                        <ul role="list" className="grid gap-3 sm:grid-cols-2">
                            {featured.slice(0, 4).map((m) => (
                                <li key={m.meal_id}>
                                    <Link
                                        href={route('recipes.show', m.meal_id)}
                                        className="flex min-h-20 items-center gap-3 rounded-2xl bg-white p-2 pr-4 text-ink shadow-md transition-transform hover:-translate-y-0.5"
                                        style={{ '--focus': '#ffffff' }}
                                    >
                                        <RecipeImage src={m.thumbnail_url} title={m.title} className="size-16 shrink-0 rounded-xl" />
                                        <span className="min-w-0">
                                            <span className="block truncate font-bold">{m.title}</span>
                                            <span className="block text-sm text-muted">{[m.category, m.area].filter(Boolean).join(' · ') || 'Recipe'}</span>
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="font-semibold">The trail is still empty. Try a search, or a surprise recipe further down.</p>
                    )}
                    <ActionLink href={route('recipes.index')} theme="light" className="w-fit">
                        See all recipes <Icon name="arrowRight" className="size-4" />
                    </ActionLink>
                </Chapter>

                {/* 4 · Cheese */}
                <Chapter
                    chapter={CHAPTERS[3]}
                    index={3}
                    number={4}
                    eyebrow="A surprise bite"
                    title="Feeling adventurous?"
                    intro="Let the jungle choose. One tap opens a random dish from anywhere in the world."
                >
                    <ActionLink href={route('recipes.random')} theme="dark" className="mx-auto w-fit">
                        <Icon name="dice" /> Surprise me
                    </ActionLink>
                </Chapter>

                {/* 5 · Patty */}
                <Chapter
                    chapter={CHAPTERS[4]}
                    index={4}
                    number={5}
                    eyebrow="Your own creation"
                    title="Make it yours"
                    intro="Every great dish started as someone's own recipe. Bake yours into the story."
                >
                    <ol className="grid gap-3">
                        {[
                            ['search', 'Find', 'Search our kitchen first, then the whole TheMealDB jungle.'],
                            ['heart', 'Save', 'Tap the heart to keep a recipe, then add your own cooking note.'],
                            ['edit', 'Share', 'Write your recipe with a photo, ingredients and steps.'],
                        ].map(([icon, t, d], i) => (
                            <li key={t} className="flex items-start gap-3">
                                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-patty">
                                    <Icon name={icon} />
                                </span>
                                <span>
                                    <span className="block text-lg font-bold">
                                        <span className="sr-only">Step {i + 1}: </span>
                                        {t}
                                    </span>
                                    <span className="block">{d}</span>
                                </span>
                            </li>
                        ))}
                    </ol>
                    {auth.user ? (
                        <ActionLink href={route('recipes.create')} theme="light" className="w-fit">
                            <Icon name="plus" /> Share a recipe
                        </ActionLink>
                    ) : (
                        <ActionLink href={route('register')} theme="light" className="w-fit">
                            Join the adventure <Icon name="arrowRight" className="size-4" />
                        </ActionLink>
                    )}
                </Chapter>

                {/* 6 · Bottom bun */}
                <Chapter
                    chapter={CHAPTERS[5]}
                    index={5}
                    number={6}
                    eyebrow="Made to be shared"
                    title="Food tastes better when shared"
                    intro="Some dishes are made to be shared. Keep cooking, keep exploring, and pass your favourites on."
                >
                    <div className="flex flex-wrap gap-3 md:justify-center">
                        <ActionLink href={route('recipes.index')} theme="dark">
                            <Icon name="search" /> Browse recipes
                        </ActionLink>
                        <ActionLink href={auth.user ? route('dashboard') : route('register')} theme="dark" variant="secondary">
                            {auth.user ? 'Open My Kitchen' : 'Create a free account'}
                        </ActionLink>
                    </div>
                </Chapter>
            </div>
        </AppLayout>
    );
}
