<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assets', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('symbol', 16)->unique();
            $table->string('name', 64);
            $table->string('type', 8);
            $table->unsignedSmallInteger('decimals');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('networks', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('slug', 32)->unique();
            $table->string('name', 64);
            $table->string('chain_id', 32)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('wallets', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->string('label', 100);
            $table->string('type', 20);
            $table->string('address', 255)->nullable();
            $table->foreignUlid('network_id')->nullable()->constrained('networks')->restrictOnDelete();
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'archived_at']);
        });

        Schema::create('crypto_transactions', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->string('type', 24);
            $table->timestampTz('occurred_at');
            $table->string('status', 16)->default('recorded');
            $table->string('platform', 100)->nullable();
            $table->string('counterparty', 255)->nullable();
            $table->string('reference', 255)->nullable();
            $table->text('notes')->nullable();
            $table->string('idempotency_key', 100)->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'idempotency_key']);
            $table->index(['user_id', 'occurred_at']);
            $table->index(['user_id', 'status']);
            $table->index(['user_id', 'type']);
        });

        Schema::create('transaction_legs', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('crypto_transaction_id')->constrained('crypto_transactions')->cascadeOnDelete();
            $table->string('direction', 3);
            $table->foreignUlid('asset_id')->constrained('assets')->restrictOnDelete();
            $table->decimal('quantity', 38, 18);
            $table->foreignUlid('wallet_id')->nullable()->constrained('wallets')->restrictOnDelete();
            $table->foreignUlid('network_id')->nullable()->constrained('networks')->restrictOnDelete();
            $table->string('tx_hash', 128)->nullable();
            $table->string('reference', 255)->nullable();
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();

            $table->index('crypto_transaction_id');
            $table->index('wallet_id');
            $table->index(['network_id', 'tx_hash']);
        });

        Schema::create('transaction_fees', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('crypto_transaction_id')->constrained('crypto_transactions')->cascadeOnDelete();
            $table->foreignUlid('asset_id')->constrained('assets')->restrictOnDelete();
            $table->decimal('amount', 38, 18);
            $table->string('category', 16);
            $table->string('reference', 255)->nullable();
            $table->timestamps();

            $table->index('crypto_transaction_id');
        });

        Schema::create('audit_events', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->string('action', 32);
            $table->string('subject_type', 32);
            $table->ulid('subject_id');
            $table->jsonb('changes')->nullable();
            $table->timestampTz('created_at')->useCurrent();

            $table->index(['user_id', 'created_at']);
            $table->index(['subject_type', 'subject_id', 'created_at']);
        });

        DB::statement("ALTER TABLE assets ADD CONSTRAINT assets_type_check CHECK (type IN ('crypto','fiat'))");
        DB::statement("ALTER TABLE wallets ADD CONSTRAINT wallets_type_check CHECK (type IN ('self_custody','exchange_account','other'))");
        DB::statement("ALTER TABLE crypto_transactions ADD CONSTRAINT crypto_transactions_type_check CHECK (type IN ('purchase','sale','deposit','withdrawal','internal_transfer','swap','p2p_purchase','p2p_sale','other'))");
        DB::statement("ALTER TABLE crypto_transactions ADD CONSTRAINT crypto_transactions_status_check CHECK (status IN ('recorded','archived'))");
        DB::statement("ALTER TABLE transaction_legs ADD CONSTRAINT transaction_legs_direction_check CHECK (direction IN ('in','out'))");
        DB::statement('ALTER TABLE transaction_legs ADD CONSTRAINT transaction_legs_quantity_check CHECK (quantity > 0)');
        DB::statement("ALTER TABLE transaction_fees ADD CONSTRAINT transaction_fees_category_check CHECK (category IN ('network','exchange','platform','other'))");
        DB::statement('ALTER TABLE transaction_fees ADD CONSTRAINT transaction_fees_amount_check CHECK (amount > 0)');

        // Append-only audit history, enforced by the database itself.
        DB::unprepared(<<<'SQL'
CREATE OR REPLACE FUNCTION audit_events_immutable() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'audit_events is append-only';
END;
$$ LANGUAGE plpgsql;
SQL);
        DB::unprepared(
            'CREATE TRIGGER audit_events_no_update_delete BEFORE UPDATE OR DELETE ON audit_events '
            .'FOR EACH ROW EXECUTE FUNCTION audit_events_immutable()'
        );
    }

    public function down(): void
    {
        DB::unprepared('DROP TRIGGER IF EXISTS audit_events_no_update_delete ON audit_events');
        DB::unprepared('DROP FUNCTION IF EXISTS audit_events_immutable()');

        Schema::dropIfExists('audit_events');
        Schema::dropIfExists('transaction_fees');
        Schema::dropIfExists('transaction_legs');
        Schema::dropIfExists('crypto_transactions');
        Schema::dropIfExists('wallets');
        Schema::dropIfExists('networks');
        Schema::dropIfExists('assets');
    }
};