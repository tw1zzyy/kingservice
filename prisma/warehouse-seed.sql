-- Run after `npx prisma db push` on a fresh database.
-- Idempotent: existing warehouse and product stock rows are left untouched.
INSERT INTO "Warehouse" ("id", "code", "name", "active", "updatedAt")
VALUES ('warehouse-main', 'MAIN', 'Hlavní sklad', TRUE, CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "WarehouseStock" ("id", "warehouseId", "productId", "onHand", "reserved", "updatedAt")
SELECT 'opening-' || p."id", w."id", p."id", p."stockQuantity", 0, CURRENT_TIMESTAMP
FROM "Product" p CROSS JOIN "Warehouse" w
WHERE w."code" = 'MAIN'
ON CONFLICT ("warehouseId", "productId") DO NOTHING;
