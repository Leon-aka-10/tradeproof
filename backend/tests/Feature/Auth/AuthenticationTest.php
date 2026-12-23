<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\Concerns\ActsAsSpa;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase, ActsAsSpa;

    private const PASSWORD = 'Correct-Horse-9battery';

    public function test_user_can_register_and_is_logged_in(): void
    {
        $this->spa()->postJson('/api/v1/register', [
            'name' => 'Ada Obi',
            'email' => 'Ada@Example.com',
            'password' => self::PASSWORD,
            'password_confirmation' => self::PASSWORD,
        ])
            ->assertCreated()
            ->assertJsonPath('data.email', 'ada@example.com')
            ->assertJsonPath('data.timezone', 'Africa/Lagos')
            ->assertJsonPath('data.display_currency', 'NGN')
            ->assertJsonMissingPath('data.password');

        $this->assertAuthenticated();
        $this->assertNotSame(self::PASSWORD, User::firstOrFail()->password);
    }

    public function test_register_rejects_weak_password_and_duplicate_email(): void
    {
        $this->spa()->postJson('/api/v1/register', [
            'name' => 'Ada', 'email' => 'ada@example.com',
            'password' => 'short1', 'password_confirmation' => 'short1',
        ])->assertUnprocessable()->assertJsonValidationErrors('password');

        User::factory()->create(['email' => 'ada@example.com']);

        $this->spa()->postJson('/api/v1/register', [
            'name' => 'Ada', 'email' => 'ADA@example.com',
            'password' => self::PASSWORD, 'password_confirmation' => self::PASSWORD,
        ])->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_user_can_login_with_correct_credentials(): void
    {
        $user = User::factory()->create(['email' => 'ada@example.com', 'password' => self::PASSWORD]);

        $this->spa()->postJson('/api/v1/login', [
            'email' => 'ada@example.com', 'password' => self::PASSWORD,
        ])->assertOk()->assertJsonPath('data.id', $user->id);

        $this->assertAuthenticatedAs($user);
    }

    public function test_login_fails_with_wrong_password(): void
    {
        User::factory()->create(['email' => 'ada@example.com', 'password' => self::PASSWORD]);

        $this->spa()->postJson('/api/v1/login', [
            'email' => 'ada@example.com', 'password' => 'wrong-password',
        ])->assertUnprocessable()->assertJsonValidationErrors('email');

        $this->assertGuest();
    }

    public function test_login_is_rate_limited_after_five_attempts(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->spa()->postJson('/api/v1/login', [
                'email' => 'ada@example.com', 'password' => 'wrong-password',
            ])->assertUnprocessable();
        }

        $this->spa()->postJson('/api/v1/login', [
            'email' => 'ada@example.com', 'password' => 'wrong-password',
        ])->assertStatus(429);
    }

    public function test_unauthenticated_requests_are_rejected(): void
    {
        $this->getJson('/api/v1/user')->assertUnauthorized();
        $this->spa()->getJson('/api/v1/user')->assertUnauthorized();
        $this->spa()->patchJson('/api/v1/user', ['name' => 'X'])->assertUnauthorized();
        $this->spa()->postJson('/api/v1/logout')->assertUnauthorized();
    }

    public function test_user_endpoint_returns_own_data_without_secrets(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->spa()->getJson('/api/v1/user')
            ->assertOk()
            ->assertJsonPath('data.id', $user->id)
            ->assertJsonMissingPath('data.password')
            ->assertJsonMissingPath('data.remember_token');
    }

    public function test_profile_update_only_changes_the_authenticated_user(): void
    {
        $a = User::factory()->create(['name' => 'User A']);
        $b = User::factory()->create(['name' => 'User B', 'timezone' => 'Africa/Lagos']);

        $this->actingAs($a)->spa()->patchJson('/api/v1/user', [
            'name' => 'Renamed A',
            'timezone' => 'Europe/London',
            'display_currency' => 'USD',
        ])->assertOk()->assertJsonPath('data.name', 'Renamed A');

        $this->assertSame('Europe/London', $a->fresh()->timezone);
        $this->assertSame('User B', $b->fresh()->name);
        $this->assertSame('Africa/Lagos', $b->fresh()->timezone);
    }

    public function test_profile_update_validates_input_and_ignores_email(): void
    {
        $user = User::factory()->create(['email' => 'ada@example.com']);

        $this->actingAs($user)->spa()->patchJson('/api/v1/user', [
            'timezone' => 'Not/AZone', 'display_currency' => 'naira',
        ])->assertUnprocessable()->assertJsonValidationErrors(['timezone', 'display_currency']);

        $this->actingAs($user)->spa()->patchJson('/api/v1/user', [
            'email' => 'hacker@example.com',
        ])->assertOk();

        $this->assertSame('ada@example.com', $user->fresh()->email);
    }

    public function test_password_change_requires_current_password(): void
    {
        $user = User::factory()->create(['password' => self::PASSWORD]);
        $new = 'Another-Strong-7passphrase';

        $this->actingAs($user)->spa()->putJson('/api/v1/user/password', [
            'current_password' => 'wrong', 'password' => $new, 'password_confirmation' => $new,
        ])->assertUnprocessable()->assertJsonValidationErrors('current_password');

        $this->actingAs($user)->spa()->putJson('/api/v1/user/password', [
            'current_password' => self::PASSWORD, 'password' => $new, 'password_confirmation' => $new,
        ])->assertNoContent();

        $this->assertTrue(Hash::check($new, $user->fresh()->password));
    }

    public function test_user_can_logout(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'web')
            ->spa()
            ->postJson('/api/v1/logout')
            ->assertNoContent();

        $this->assertGuest('web');
    }
        public function test_register_accepts_timezone_and_display_currency(): void
    {
        $this->spa()->postJson('/api/v1/register', [
            'name' => 'Ada Obi',
            'email' => 'ada@example.com',
            'password' => self::PASSWORD,
            'password_confirmation' => self::PASSWORD,
            'timezone' => 'Europe/London',
            'display_currency' => 'USD',
        ])
            ->assertCreated()
            ->assertJsonPath('data.timezone', 'Europe/London')
            ->assertJsonPath('data.display_currency', 'USD');
    }

    public function test_register_rejects_invalid_timezone_or_currency(): void
    {
        $this->spa()->postJson('/api/v1/register', [
            'name' => 'Ada Obi',
            'email' => 'ada@example.com',
            'password' => self::PASSWORD,
            'password_confirmation' => self::PASSWORD,
            'timezone' => 'Not/AZone',
            'display_currency' => 'naira',
        ])->assertUnprocessable()->assertJsonValidationErrors(['timezone', 'display_currency']);
    }
}
