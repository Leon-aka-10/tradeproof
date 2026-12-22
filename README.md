# TradeProof

Nigeria-first, non-custodial crypto transaction record and reconciliation
platform. Source of truth: docs/ and the Master Product and Engineering Brief.

## Local development

    cp .env.example .env            # then set a password and HOST_UID/HOST_GID
    docker compose up -d --build
    docker compose run --rm --user www-data backend composer install
    docker compose exec backend php artisan migrate

| Service  | URL                          |
|----------|------------------------------|
| Frontend | http://localhost:3000        |
| API      | http://localhost:8080        |
| Health   | http://localhost:8080/health |
| Postgres | 127.0.0.1:5433               |

## Tests

    docker compose exec backend php artisan test
    docker compose exec frontend npm run lint && npm run build

## Rules

Modular monolith. Money is decimal strings and bcmath, never float.
No secrets in Git. See docs/ for architecture decisions.