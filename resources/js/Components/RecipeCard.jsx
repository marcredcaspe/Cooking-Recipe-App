import { Link } from '@inertiajs/react';
import route from '@/route';
import FavoriteButton from './FavoriteButton';
import Icon from './Icon';
import RecipeImage from './RecipeImage';

/**
 * One recipe in a grid. The whole card is clickable through a single
 * "stretched" link on the title, so keyboard and screen-reader users get
 * exactly one link per card, and the favourite button stays a separate,
 * valid control (pattern adapted from 21st.dev's Product Card).
 */
export default function RecipeCard({ meal, favorite = false, headingLevel = 3, footer = null }) {
    const Heading = `h${headingLevel}`;
    const isCommunity = meal.source === 'USER';

    return (
        <article className="group card relative flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md has-[a:focus-visible]:outline-3 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-600">
            <div className="relative aspect-[4/3] overflow-hidden bg-brand-50">
                <RecipeImage
                    src={meal.thumbnail_url}
                    title={meal.title}
                    className="size-full transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="absolute right-3 top-3">
                    <FavoriteButton mealId={meal.meal_id} title={meal.title} initial={favorite} />
                </div>
            </div>

            <div className="flex flex-1 flex-col gap-2 p-4">
                <div className="flex flex-wrap gap-1.5 text-sm font-semibold">
                    {meal.category && <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-brand-700">{meal.category}</span>}
                    {meal.area && <span className="rounded-full bg-leaf-50 px-2.5 py-0.5 text-leaf-700">{meal.area}</span>}
                    <span className="rounded-full bg-cream px-2.5 py-0.5 text-muted">
                        {isCommunity ? 'Community' : 'TheMealDB'}
                    </span>
                </div>

                <Heading className="text-lg font-bold leading-snug">
                    <Link
                        href={route('recipes.show', meal.meal_id)}
                        className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none hover:underline"
                    >
                        {meal.title}
                    </Link>
                </Heading>

                {meal.creator?.name && (
                    <p className="flex items-center gap-1 text-sm text-muted">
                        <Icon name="user" className="size-4" /> by {meal.creator.name}
                    </p>
                )}

                {footer && <div className="relative z-10 mt-auto pt-2">{footer}</div>}
            </div>
        </article>
    );
}
