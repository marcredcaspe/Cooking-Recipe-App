import Button from '@/Components/Button';
import AppLayout from '@/Layouts/AppLayout';
import route from '@/route';

const copy = {
    403: ['Not allowed', 'You do not have permission to do that. Only the person who wrote a recipe can change it.'],
    404: ['Recipe not found', 'We could not find that page. It may have been deleted, or the link is wrong.'],
    429: ['Slow down a little', 'Too many requests in a short time. Wait a minute, then try again.'],
    500: ['Something broke', 'An unexpected error happened on our side. Please try again.'],
    503: ['Back soon', 'The kitchen is closed for maintenance. Please check back shortly.'],
};

export default function Error({ status }) {
    const [title, text] = copy[status] ?? copy[500];

    return (
        <AppLayout title={title}>
            <section className="container-page flex flex-col items-center py-24 text-center">
                <p className="font-display text-7xl font-bold text-brand-600" aria-hidden="true">
                    {status}
                </p>
                <h1 className="mt-4 text-3xl font-bold">
                    <span className="sr-only">Error {status}: </span>
                    {title}
                </h1>
                <p className="mt-3 max-w-md text-muted">{text}</p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <Button href={route('home')}>Go to home</Button>
                    <Button href={route('recipes.index')} variant="secondary">
                        Browse recipes
                    </Button>
                </div>
            </section>
        </AppLayout>
    );
}
