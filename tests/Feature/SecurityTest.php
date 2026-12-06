<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_security_headers_are_sent(): void
    {
        $this->get('/')
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    }

    public function test_old_debug_routes_that_allowed_account_takeover_are_gone(): void
    {
        $victim = User::factory()->create(['password' => 'Password123']);
        $attacker = User::factory()->create();

        $response = $this->actingAs($attacker)->post('/meal/test-submit', [
            'user_id' => $victim->id,
            'name' => 'pwned',
            'email' => $victim->email,
            'password' => 'attacker1',
        ]);
        $this->assertContains($response->status(), [404, 405]);

        $this->actingAs($attacker)->post('/users', [])->assertNotFound();
        $this->assertSame($victim->name, $victim->fresh()->name);
    }

    public function test_shared_user_data_does_not_include_secrets(): void
    {
        $user = User::factory()->create();

        $page = $this->actingAs($user)->get('/dashboard')->viewData('page');

        $this->assertSame(['id', 'name', 'email'], array_keys($page['props']['auth']['user']));
    }

    public function test_media_route_cannot_read_other_files(): void
    {
        $this->get('/media/../.env')->assertNotFound();
        $this->get('/media/recipes/..%2F..%2F.env')->assertNotFound();
    }
}
