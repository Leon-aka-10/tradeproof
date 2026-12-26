<?php

use App\Http\Controllers\Api\V1\Auth\LoginController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\Auth\RegisterController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\EvidenceController;
use App\Http\Controllers\Api\V1\PasswordController;
use App\Http\Controllers\Api\V1\PaymentController;
use App\Http\Controllers\Api\V1\ReferenceDataController;
use App\Http\Controllers\Api\V1\TransactionController;
use App\Http\Controllers\Api\V1\UserController;
use App\Http\Controllers\Api\V1\WalletController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::post('register', RegisterController::class)
        ->middleware('throttle:register');

    Route::post('login', LoginController::class)
        ->middleware('throttle:login');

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

        // Fiat payment routes
        Route::get('payments', [PaymentController::class, 'all']);

        Route::get('transactions/{transaction}/payments', [PaymentController::class, 'index']);
        Route::post('transactions/{transaction}/payments', [PaymentController::class, 'store']);

        Route::patch('payments/{payment}', [PaymentController::class, 'update']);
        Route::post('payments/{payment}/submit', [PaymentController::class, 'submit']);
        Route::post('payments/{payment}/reconcile', [PaymentController::class, 'reconcile']);
        Route::post('payments/{payment}/confirm', [PaymentController::class, 'confirm']);
        Route::post('payments/{payment}/dispute', [PaymentController::class, 'dispute']);
        Route::post('payments/{payment}/close', [PaymentController::class, 'close']);

        // Transaction evidence routes
        Route::get('transactions/{transaction}/evidence', [EvidenceController::class, 'index']);

        Route::post('transactions/{transaction}/evidence', [EvidenceController::class, 'store'])
            ->middleware('throttle:uploads');

        Route::get('evidence/{evidence}', [EvidenceController::class, 'show']);
        Route::get('evidence/{evidence}/file', [EvidenceController::class, 'file']);
        Route::delete('evidence/{evidence}', [EvidenceController::class, 'destroy']);
    });
});
