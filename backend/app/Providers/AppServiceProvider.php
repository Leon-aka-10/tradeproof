<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Password::defaults(
            fn () => Password::min(12)->letters()->numbers()
        );

        RateLimiter::for(
            'login',
            fn (Request $request) => Limit::perMinute(5)->by(
                strtolower((string) $request->input('email'))
                .'|'.$request->ip()
            )
        );

        RateLimiter::for(
            'register',
            fn (Request $request) => Limit::perMinute(5)
                ->by($request->ip())
        );

        RateLimiter::for(
            'uploads',
            fn (Request $request) => Limit::perMinute(30)->by(
                'uploads|'.($request->user()?->id ?? $request->ip())
            )
        );
    }
}