<?php

namespace Database\Seeders;

use App\Models\Meal;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Demo data so the app is usable offline right after setup.
 * Demo login: demo@kusina.test / Password123  (local development only)
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $demo = User::firstOrCreate(
            ['email' => 'demo@kusina.test'],
            ['name' => 'Demo Cook', 'password' => 'Password123']
        );

        foreach ($this->recipes() as $recipe) {
            if (Meal::where('title', $recipe['title'])->exists()) {
                continue;
            }

            $meal = Meal::create([
                'title' => $recipe['title'],
                'category' => $recipe['category'],
                'area' => 'Filipino',
                'source' => Meal::SOURCE_USER,
                'user_id' => $demo->id,
            ]);

            $meal->ingredients()->createMany(
                collect($recipe['ingredients'])->map(fn ($t, $i) => ['position' => $i, 'ingredient' => $t])->all()
            );
            $meal->steps()->createMany(
                collect($recipe['steps'])->map(fn ($t, $i) => ['step_number' => $i + 1, 'step_description' => $t])->all()
            );
        }
    }

    /**
     * @return list<array{title: string, category: string, ingredients: list<string>, steps: list<string>}>
     */
    private function recipes(): array
    {
        return [
            [
                'title' => 'Chicken Adobo',
                'category' => 'Chicken',
                'ingredients' => [
                    '1 kg chicken thighs and drumsticks',
                    '1/2 cup soy sauce',
                    '1/3 cup cane vinegar',
                    '1 head garlic, crushed',
                    '3 bay leaves',
                    '1 tsp whole black peppercorns',
                    '1 cup water',
                    '1 tbsp brown sugar (optional)',
                ],
                'steps' => [
                    'Marinate the chicken in soy sauce and garlic for at least 30 minutes.',
                    'Brown the chicken pieces in a hot pan with a little oil, skin side first.',
                    'Add the marinade, water, bay leaves and peppercorns. Bring to a boil.',
                    'Pour in the vinegar and let it boil for 2 minutes without stirring.',
                    'Cover and simmer for 30 minutes until the chicken is tender.',
                    'Uncover and reduce the sauce until it coats the chicken. Serve with rice.',
                ],
            ],
            [
                'title' => 'Sinigang na Baboy',
                'category' => 'Pork',
                'ingredients' => [
                    '800 g pork ribs, cut into pieces',
                    '1 onion, quartered',
                    '2 tomatoes, quartered',
                    '1 radish (labanos), sliced',
                    '1 bunch kangkong (water spinach)',
                    '6 pieces sitaw (string beans), cut',
                    '2 green chilies (siling haba)',
                    '1 pack tamarind soup base or 250 g fresh tamarind',
                    '2 litres water',
                    'Fish sauce to taste',
                ],
                'steps' => [
                    'Boil the pork in water, skimming off the scum, then add onion and tomatoes.',
                    'Simmer for 45 minutes or until the pork is tender.',
                    'Stir in the tamarind base, then add radish and string beans. Cook for 5 minutes.',
                    'Add the chilies and kangkong and cook for 2 more minutes.',
                    'Season with fish sauce and serve hot.',
                ],
            ],
            [
                'title' => 'Pancit Canton',
                'category' => 'Pasta',
                'ingredients' => [
                    '250 g pancit canton noodles',
                    '200 g chicken breast, sliced thin',
                    '1 carrot, julienned',
                    '2 cups cabbage, sliced',
                    '1 cup snow peas',
                    '4 cloves garlic, minced',
                    '1 onion, sliced',
                    '3 tbsp soy sauce',
                    '2 tbsp oyster sauce',
                    '2 cups chicken stock',
                    'Calamansi, to serve',
                ],
                'steps' => [
                    'Sauté garlic and onion in oil, then add the chicken and cook until no longer pink.',
                    'Add carrots, snow peas and cabbage and stir-fry for 2 minutes.',
                    'Pour in the stock, soy sauce and oyster sauce and bring to a boil.',
                    'Add the noodles and toss until they absorb the liquid.',
                    'Serve with calamansi on the side.',
                ],
            ],
            [
                'title' => 'Leche Flan',
                'category' => 'Dessert',
                'ingredients' => [
                    '10 egg yolks',
                    '1 can (300 ml) condensed milk',
                    '1 can (370 ml) evaporated milk',
                    '1 tsp vanilla extract',
                    '1 cup white sugar (for the caramel)',
                ],
                'steps' => [
                    'Melt the sugar in the llanera over low heat until golden, then let it set.',
                    'Gently mix the yolks, condensed milk, evaporated milk and vanilla. Avoid bubbles.',
                    'Strain the mixture into the llanera and cover with foil.',
                    'Steam over low heat for 35 to 40 minutes, until a toothpick comes out clean.',
                    'Chill, then run a knife around the edge and flip onto a plate.',
                ],
            ],
        ];
    }
}
