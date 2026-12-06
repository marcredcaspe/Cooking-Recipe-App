<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_visitor_can_register_and_gets_a_server_generated_id(): void
    {
        $this->post('/register', [
            'id' => 'HACKED0001',
            'name' => 'Dexter',
            'email' => 'Dexter@Example.com',
            'password' => 'Password123',
            'password_confirmation' => 'Password123',
        ])->assertRedirect('/dashboard');

        $user = User::where('email', 'dexter@example.com')->firstOrFail();
        $this->assertNotSame('HACKED0001', $user->id);
        $this->assertAuthenticatedAs($user);
    }

    public function test_weak_passwords_are_rejected(): void
    {
        $this->post('/register', [
            'name' => 'Dexter',
            'email' => 'dexter@example.com',
            'password' => 'short',
            'password_confirmation' => 'short',
        ])->assertSessionHasErrors('password');
    }

    public function test_login_with_remember_me_works(): void
    {
        // This used to crash because the Users table had no remember_token column.
        $user = User::factory()->create(['password' => 'Password123']);

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'Password123',
            'remember' => true,
        ])->assertRedirect('/dashboard');

        $this->assertAuthenticatedAs($user);
        $this->assertNotNull($user->fresh()->remember_token);
    }

    public function test_login_is_locked_after_five_failed_attempts(): void
    {
        $user = User::factory()->create(['password' => 'Password123']);

        for ($i = 0; $i < 5; $i++) {
            $this->post('/login', ['email' => $user->email, 'password' => 'wrong-password1']);
        }

        $this->post('/login', ['email' => $user->email, 'password' => 'Password123'])
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_logout_ends_the_session(): void
    {
        $this->actingAs(User::factory()->create())
            ->post('/logout')
            ->assertRedirect('/');

        $this->assertGuest();
    }

    public function test_dashboard_requires_login(): void
    {
        $this->get('/dashboard')->assertRedirect('/login');
    }
}
