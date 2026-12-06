<?php

namespace Tests\Unit;

use App\Services\MealDBService;
use PHPUnit\Framework\TestCase;

class ExampleTest extends TestCase
{
    public function test_instructions_are_split_into_clean_steps(): void
    {
        $steps = (new MealDBService)->steps("STEP 1\r\n**Heat the pan.**\r\n\r\n2) Add oil\nStep 3: Fry the garlic.");

        $this->assertSame(['Heat the pan.', 'Add oil', 'Fry the garlic.'], $steps);
    }

    public function test_ingredients_merge_measure_and_name(): void
    {
        $list = (new MealDBService)->ingredients([
            'strIngredient1' => 'Garlic', 'strMeasure1' => '3 cloves',
            'strIngredient2' => '', 'strMeasure2' => ' ',
            'strIngredient3' => 'Salt', 'strMeasure3' => null,
        ]);

        $this->assertSame(['3 cloves Garlic', 'Salt'], $list);
    }
}
