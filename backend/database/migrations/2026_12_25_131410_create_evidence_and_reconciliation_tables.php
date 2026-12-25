<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fiat_payments', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->foreignUlid('crypto_transaction_id')->constrained('crypto_transactions')->restrictOnDelete();
            $table->foreignUlid('currency_asset_id')->constrained('assets')->restrictOnDelete();
            $table->decimal('expected_amount', 38, 18);
            $table->decimal('actual_amount', 38, 18)->nullable();
            $table->string('payment_method', 100)->nullable();
            $table->string('reference', 255)->nullable();
            $table->string('state', 32)->default('awaiting_payment');
            $table->timestamp('state_changed_at')->nullable();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('disputed_at')->nullable();
            $table->timestamp('closed_at')->nullable();
            $table->text('dispute_reason')->nullable();
            $table->text('confirmation_note')->nullable();
            $table->timestamps();

            $table->unique('crypto_transaction_id');
            $table->index(['user_id', 'state']);
        });

        Schema::create('evidence_files', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->foreignUlid('crypto_transaction_id')->constrained('crypto_transactions')->restrictOnDelete();
            $table->foreignUlid('fiat_payment_id')->nullable()->constrained('fiat_payments')->restrictOnDelete();
            $table->string('original_name', 255);
            $table->string('mime_type', 100);
            $table->unsignedBigInteger('size_bytes');
            $table->char('sha256', 64);
            $table->string('disk', 20);
            $table->string('path', 255);
            $table->timestamps();

            $table->index('crypto_transaction_id');
            $table->index('fiat_payment_id');
            $table->index(['user_id', 'sha256']);
        });

        // Lets one transaction's timeline include its payment and evidence events.
        Schema::table('audit_events', function (Blueprint $table) {
            $table->ulid('context_id')->nullable()->index();
        });

        DB::statement("ALTER TABLE fiat_payments ADD CONSTRAINT fiat_payments_state_check CHECK (state IN ('draft','awaiting_payment','payment_evidence_uploaded','awaiting_user_verification','confirmed_by_user','disputed','closed'))");
        DB::statement('ALTER TABLE fiat_payments ADD CONSTRAINT fiat_payments_expected_check CHECK (expected_amount > 0)');
        DB::statement('ALTER TABLE fiat_payments ADD CONSTRAINT fiat_payments_actual_check CHECK (actual_amount IS NULL OR actual_amount >= 0)');
    }

    public function down(): void
    {
        Schema::table('audit_events', function (Blueprint $table) {
            $table->dropColumn('context_id');
        });

        Schema::dropIfExists('evidence_files');
        Schema::dropIfExists('fiat_payments');
    }
};