<?php

use App\Http\Controllers\Api\V1\Auth\LoginController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\Auth\RegisterController;
use App\Http\Controllers\Api\V1\PasswordController;
use App\Http\Controllers\Api\V1\ReferenceDataController;
use App\Http\Controllers\Api\V1\TransactionController;
use App\Http\Controllers\Api\V1\UserController;
use App\Http\Controllers\Api\V1\WalletController;
use App\Http\Controllers\Api\V1\DashboardController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::post('register', RegisterController::class)->middleware('throttle:register');
    Route::post('login', LoginController::class)->middleware('throttle:login');

    Route::middleware(['auth:sanctum', 'throttle:120,1'])->group(function () {
        Route::post('logout', LogoutController::class);
        Route::get('user', [UserController::class, 'show']);
        Route::patch('user', [UserController::class, 'update']);
        Route::put('user/password', PasswordController::class);

        Route::get('assets', [ReferenceDataController::class, 'assets']);
        Route::get('networks', [ReferenceDataController::class, 'networks']);

        Route::apiResource('wallets', WalletController::class);

        Route::get('dashboard/summary', DashboardController::class);

        Route::get('transactions/{transaction}/timeline', [TransactionController::class, 'timeline']);
        Route::apiResource('transactions', TransactionController::class);
    });
});