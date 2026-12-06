import '@fontsource/anton/400.css';
import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import { MotionConfig } from 'framer-motion';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';

const appName = import.meta.env.VITE_APP_NAME || 'Kusina Recipes';

createInertiaApp({
    title: (title) => (title ? `${title} · ${appName}` : appName),
    resolve: (name) => resolvePageComponent(
            `./Pages/${name}.jsx`,
            // MealDetails and Meals/Index are old re-export stubs; leaving them out
            // keeps one build entry per real page.
            import.meta.glob(['./Pages/**/*.jsx', '!./Pages/MealDetails.jsx', '!./Pages/Meals/**']),
        ),
    setup({ el, App, props }) {
        createRoot(el).render(
            <MotionConfig reducedMotion="user">
                <App {...props} />
            </MotionConfig>,
        );
    },
    progress: {
        color: '#d02500',
        delay: 200,
        showSpinner: false,
    },
});
