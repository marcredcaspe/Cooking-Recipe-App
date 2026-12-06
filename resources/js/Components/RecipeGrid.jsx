import { motion } from 'framer-motion';
import RecipeCard from './RecipeCard';

export default function RecipeGrid({ meals, favoriteIds = [], headingLevel = 3, renderFooter }) {
    const saved = new Set(favoriteIds);

    return (
        <ul role="list" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {meals.map((meal, i) => (
                <motion.li
                    key={meal.meal_id}
                    className="flex"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.35, delay: Math.min(i, 8) * 0.04 }}
                    whileHover={{ y: -4 }}
                >
                    <div className="w-full">
                        <RecipeCard meal={meal} favorite={saved.has(meal.meal_id)} headingLevel={headingLevel} footer={renderFooter?.(meal)} />
                    </div>
                </motion.li>
            ))}
        </ul>
    );
}
