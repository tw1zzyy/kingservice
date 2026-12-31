# KING SERVICE — B2B platform (Phase 2: public website)

Next.js App Router + React + TypeScript + Prisma + PostgreSQL foundation.

## Routes

- `/` — Czech public homepage
- `/catalog` — searchable sample wholesale catalogue
- `/equipment` — professional catering equipment overview
- `/offers` — wholesale offers overview
- `/why-us` — company benefits
- `/become-customer` — B2B customer enquiry form
- `/about` — company profile
- `/contact` — contact details and enquiry form
- `/login` — B2B access request page
- `/register` — registration enquiry page
- `/admin` — Phase 1 administration dashboard

## Phase 2 included

- Responsive public website using KING SERVICE white / anthracite / restrained green identity.
- Czech, English and German language selector for homepage copy.
- Public navigation and all required page routes.
- Category, featured product and catering equipment sections.
- Searchable sample product catalogue.
- Customer-specific pricing access messaging; prices are intentionally hidden on the public catalogue.
- B2B registration/contact enquiry UI.
- Contact links for phone, email and WhatsApp.
- Preserved Phase 1 admin dashboard under `/admin`.

## Important implementation boundary

This is a front-end development increment. Catalogue entries and page copy are demonstration content. The enquiry form currently shows a local confirmation only and does not send or persist submissions. B2B login/registration, authenticated customer-specific prices, database-backed product catalogue, cart, checkout, order persistence, real product photography, SEO/legal pages and production integrations are not yet connected. Do not treat this as a production storefront until those systems are implemented and tested.

## Run locally

Requirements: Node.js 20.9+, PostgreSQL 15+.

```bash
npm install
cp .env.example .env
# Set DATABASE_URL in .env
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

Open http://localhost:3000. The administration demo is at http://localhost:3000/admin.

## Next

Phase 3: secure B2B authentication, customer account isolation, database-backed catalogue, customer price resolver, shopping cart, checkout, order history and repeat ordering.

## Phase 3 — B2B customer portal

### Added routes
- `/login` — email/password login
- `/register` — company registration request (new accounts are inactive until approved)
- `/account` — customer portal with customer-specific catalog, cart, checkout and order history
- `GET /api/auth/me`, `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/logout`
- `GET /api/catalog` — returns prices only for the authenticated customer's account
- `GET/POST /api/orders` — customer-isolated order history and server-priced checkout

### Security and pricing notes
- Passwords are hashed with bcrypt; the session is a signed JWT in an HttpOnly, SameSite=Lax cookie.
- Customer registration creates an inactive account. An administrator must activate both the customer and user records before login.
- The order endpoint derives the customer from the authenticated session; it does not accept a customer ID from the browser.
- Prices are recalculated server-side using the specified priority: customer promotion, customer standard price, default selling price. The agreed unit price and product name/SKU are snapshotted into order items.
- Customer order history is filtered by the authenticated customer ID.
- VAT is currently stored as 0 pending configuration of the correct Czech VAT treatment per product/category. Do not use this build for tax invoices until VAT rules are configured and tested.
- Configure a unique, random `AUTH_SECRET` and HTTPS before deployment. Add rate limiting, CSRF/origin protection, account approval tooling, and production security review before public launch.

### Setup
```bash
npm install
cp .env.example .env
# Set DATABASE_URL and a unique AUTH_SECRET
npx prisma generate
npx prisma migrate dev --name phase3_b2b_portal
npm run dev
```

## Phase 4 — administrative customer approval and order operations

### Added routes
- `/admin/operations` — protected operational workspace for administrators.
- `GET /api/admin/customers` — customer register with user accounts and order counts.
- `PATCH /api/admin/customers/:id` — activate/deactivate a customer and all linked B2B users in one transaction.
- `GET /api/admin/orders` — latest 200 orders with customer and line-item details.
- `PATCH /api/admin/orders/:id` — update an order to one of the defined workflow statuses.

### Controls
- All operational API routes require a valid session with the `ADMIN` role.
- Customer approval updates both `Customer.active` and linked `User.active`; a newly approved customer can then sign in.
- Order status and customer activation changes are written to `AuditLog`.
- The existing `/admin` dashboard links to the new operational workspace.

### First administrator bootstrap
Public registration intentionally creates only inactive `CUSTOMER` users. Create the first admin account by registering a user through `/register`, then promote that user directly in PostgreSQL using the verified email address:

```sql
UPDATE "User"
SET role = 'ADMIN', active = TRUE, "customerId" = NULL
WHERE email = 'admin@example.cz';
```

Use the exact email registered for the administrator. Do not expose public admin registration.

### Current boundaries
This increment implements customer approval and order status operations. It does not yet implement admin-side manual order creation, inventory reservation/dispatch, customer price-list editing, supplier purchasing, delivery planning, invoicing, or VAT calculation. VAT remains a zero-rate placeholder and must be configured per product/tax category before any tax documents or production accounting use.
- The entire `/admin` route tree is protected by a server-side layout requiring the `ADMIN` role; non-admin sessions are redirected to `/login`.


## Phase 5 — product catalogue and customer pricing administration

### Added routes
- `/admin/catalog` — protected product, category and customer-price workspace.
- `GET/POST /api/admin/products` — list and create products.
- `PATCH/DELETE /api/admin/products/:id` — update products or deactivate them without deleting historical order references.
- `GET/POST /api/admin/categories` — list and create product categories.
- `GET/POST /api/admin/prices` — inspect a customer's price history and add a dated standard or promotional price.

### Included
- Product SKU, EAN, descriptions, brand/manufacturer, category, unit, pack quantity, minimum order quantity, purchase/selling price, currency and stock thresholds.
- Category creation and searchable product list.
- Customer-specific STANDARD and PROMOTIONAL prices with validity dates. A new open-ended price closes the previous open-ended price of the same type for that customer/product.
- Audit log entries for product, category and customer-price changes. All management endpoints require ADMIN.
- Product deactivation is a soft operation to preserve order history.

### Boundaries
Product image upload/storage, technical-specification fields beyond the description, supplier linkage, Excel import/export, percentage markups, customer price-list copying, general promotional prices, and a dedicated price-history comparison UI are not included yet. VAT remains a zero-rate placeholder; do not use for tax invoicing until Czech VAT treatment is configured and tested.

### Setup
Run `npm install`, `npx prisma generate`, apply the existing schema with `npx prisma migrate dev --name phase5_catalog_pricing`, then `npm run dev`. No schema change is required for this increment because the existing Product, Category and CustomerPrice models support these features.

## Phase 6 — warehouse inventory and stock movements

### Added routes
- `/admin/warehouse` — protected stock dashboard for the primary warehouse.
- `GET /api/admin/warehouse` — current on-hand/reserved quantities and the latest 100 movements.
- `POST /api/admin/warehouse/movements` — receipt, issue and inventory-count adjustment operations.
- `PATCH /api/admin/orders/:id` now integrates stock reservation and dispatch: moving an order into `CONFIRMED` reserves its line quantities; `PREPARING` and `READY_FOR_DELIVERY` retain the reservation; moving to `OUT_FOR_DELIVERY` deducts physical stock and clears the reservation; cancelling a reserved order releases its reservation.

### Inventory model
- Added `Warehouse`, `WarehouseStock` and `StockMovement` models.
- The first warehouse is created as `MAIN` / `Hlavní sklad`.
- The migration copies each existing Product.stockQuantity into the primary warehouse once, preserving the existing stock figure.
- Product.stockQuantity remains a compatibility mirror of the primary warehouse on-hand quantity. Product editing no longer changes this value; all subsequent stock changes must go through warehouse operations.
- Stock movement and order status changes run inside database transactions with serializable isolation. Issue operations cannot consume reserved quantities; inventory adjustments cannot set physical stock below reservations.
- Every manual stock movement and order status transition is written to the audit log; movements retain the operator, reference, note and resulting stock/reservation balances.

### Apply the schema update
This repository's earlier increments did not include a complete baseline migration history. Choose the path that matches the database:

- **Existing KING SERVICE database whose Phase 1–5 schema is already deployed:** back up the database, then run `npx prisma migrate deploy`. This adds the warehouse tables and imports the current `Product.stockQuantity` values into the primary warehouse.
- **Fresh database:** run `npx prisma db push`, then execute `prisma/warehouse-seed.sql` against PostgreSQL. This creates the primary warehouse and imports initial stock balances without overwriting existing warehouse rows.

Then run:
```bash
npx prisma generate
npm run build
```
Back up the database before applying schema changes. Do not execute the incremental migration SQL manually on a database where the migration has already been applied.
### Operational boundaries
This increment implements one primary warehouse. Multi-warehouse transfers, supplier purchase orders, batch/lot and expiry tracking, barcode scanning, serial numbers, delivery route planning, and stocktake document approval are not included. Order reservations use the main warehouse only. VAT remains a zero-rate placeholder and must be configured separately.


## Oprava instalace a sestavení (hotfix)

Tento balíček opravuje chyby nalezené při instalaci na Windows: Prisma schema používá platné víceřádkové bloky, transakční callback má explicitní typ `Prisma.TransactionClient` a chybně zapsané selektory `.@media` v CSS jsou opraveny na `@media`.

Po rozbalení balíčku do projektové složky spusťte:

```powershell
npm install
npm exec prisma generate
npm run build
```

Před `prisma migrate deploy` ověřte, že databáze již obsahuje tabulky z předchozích etap. Migrace ve složce `prisma/migrations` obsahuje změny skladu; nepoužívejte ji jako náhradu migrací základního schématu. Pokud jde o novou databázi, je nejprve nutné připravit a ověřit počáteční migraci celého schématu.

Upozornění npm audit (6 zranitelností) je nutné řešit samostatně: nejprve spusťte `npm audit` a zkontrolujte konkrétní balíčky. Nedoporučuje se spouštět `npm audit fix --force` bez kontroly kompatibility Next.js a Prisma.


### Дополнительное исправление сборки (orders API)

В `src/app/api/orders/route.ts` явно задан тип `string[]` для списка ID товаров, чтобы Prisma принимала его в фильтре `id.in`. В `next.config.ts` задан `outputFileTracingRoot: process.cwd()` для устранения неоднозначности корня workspace при наличии lockfile выше папки проекта.

После распаковки выполните `npx prisma generate` и `npm run build`. Для обновления зависимостей без принудительного major-перехода используйте `npm audit fix`, затем повторно проверьте `npm audit`. Не используйте `npm audit fix --force`, пока отдельно не проверена совместимость перехода на Next.js 16.

### Hotfix 6c — TypeScript в создании заказа

В `src/app/api/orders/route.ts` явно типизированы транзакционный клиент Prisma и параметры `reduce` для расчёта subtotal. После распаковки выполните `npx prisma generate` и `npm run build`.

### Зависимости и npm audit

После `npm audit fix` проверьте версии через `npm ls next prisma @prisma/client postcss`. Не используйте `npm audit fix --force` без отдельной проверки совместимости: команда предлагает переход на Next.js 16. Оставшиеся предупреждения PostCSS связаны с зависимостью внутри Next.js 15; не добавляйте override PostCSS без проверки совместимости и повторной сборки.

## Fáze 7 — Nákup a dodavatelé

Přidán modul evidence dodavatelů, nákupních objednávek a příjmu zboží.

- Administrace: `/admin/procurement`
- API dodavatelů: `GET/POST/PATCH /api/admin/suppliers`
- API nákupů: `GET/POST /api/admin/purchases`
- Změna stavu: `PATCH /api/admin/purchases/[id]`
- Příjem (umožňuje částečný příjem): `POST /api/admin/purchases/[id]/receive`
- Nová migrace: `prisma/migrations/202612300001_procurement`

Příjem zboží aktualizuje `WarehouseStock`, synchronizuje `Product.stockQuantity`, aktualizuje poslední `Product.purchasePrice`, vytváří `StockMovement` typu `RECEIPT` a dokument `GoodsReceipt`. Příjem probíhá transakčně.

Před nasazením zálohujte databázi. Zkontrolujte, že historie Prisma migrací odpovídá aktuální databázi. Pokud byla původní databáze vytvořena přes `prisma db push` a nemá záznamy o základních migracích, nejprve je potřeba správně baseline-ovat existující schéma; nepouštějte `prisma migrate deploy` naslepую.

Příkazy po rozbalení:

```powershell
npm install
npx prisma generate
npx prisma migrate deploy
npm run build
```
