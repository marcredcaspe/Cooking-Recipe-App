/**
 * Tiny named-route helper that mirrors routes/web.php and routes/auth.php.
 * (Ziggy would generate this automatically; a hand-written map avoids an
 * extra dependency for a small app.)
 */
const enc = encodeURIComponent;

const routes = {
    home: () => '/',
    login: () => '/login',
    register: () => '/register',
    logout: () => '/logout',
    dashboard: () => '/dashboard',
    'recipes.index': () => '/recipes',
    'recipes.random': () => '/recipes/random',
    'recipes.create': () => '/recipes/create',
    'recipes.store': () => '/recipes',
    'recipes.show': (id) => `/recipes/${enc(id)}`,
    'recipes.edit': (id) => `/recipes/${enc(id)}/edit`,
    'recipes.update': (id) => `/recipes/${enc(id)}`,
    'recipes.destroy': (id) => `/recipes/${enc(id)}`,
    'favorites.store': (id) => `/favorites/${enc(id)}`,
    'favorites.update': (id) => `/favorites/${enc(id)}`,
    'favorites.destroy': (id) => `/favorites/${enc(id)}`,
    'password.request': () => '/forgot-password',
    'password.email': () => '/forgot-password',
    'password.reset': (token) => `/reset-password/${enc(token)}`,
    'password.store': () => '/reset-password',

    // Old names, kept so older code keeps working.
    welcome: () => '/',
    'meal.details': (id) => `/recipes/${enc(id)}`,
    'dashboard.random': () => '/recipes/random',
    'recipes.delete': (id) => `/recipes/${enc(id)}`,
};

export default function route(name, ...params) {
    const build = routes[name];

    if (!build) {
        if (import.meta.env.DEV) {
            console.warn(`[route] Unknown route "${name}"`);
        }
        return '#';
    }

    return build(...params);
}
