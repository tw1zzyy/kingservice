import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export async function ensureMainWarehouse(tx: Prisma.TransactionClient | typeof prisma = prisma) {
  return tx.warehouse.upsert({
    where: { code: 'MAIN' },
    update: {},
    create: { code: 'MAIN', name: 'Hlavní sklad' },
  });
}
