import { getCloudflareContext } from "@opennextjs/cloudflare";

type Row = Record<string, unknown>;
function database() {
  return (getCloudflareContext().env as unknown as { DB: D1Database }).DB;
}

export const COMPANY_AD_SLOTS = [
  "global-left", "global-right", "home-top", "home-middle", "home-bottom",
  "packages-top", "packages-bottom", "contact-bottom", "help-bottom", "legal-bottom",
] as const;

export type WalletSummary = { balanceKurus: number; transactions: Array<{ id: string; type: string; amountKurus: number; description: string; createdAt: string }> };

export async function companyWallet(companyId: string): Promise<WalletSummary> {
  const db = database();
  const [balance, transactions] = await Promise.all([
    db.prepare('SELECT COALESCE(SUM("amountKurus"),0) AS balance FROM "CompanyWalletTransaction" WHERE "companyId"=?1').bind(companyId).first<Row>(),
    db.prepare('SELECT "id","type","amountKurus","description","createdAt" FROM "CompanyWalletTransaction" WHERE "companyId"=?1 ORDER BY "createdAt" DESC LIMIT 30').bind(companyId).all<Row>(),
  ]);
  return {
    balanceKurus: Number(balance?.balance ?? 0),
    transactions: transactions.results.map((r) => ({
      id: String(r.id), type: String(r.type), amountKurus: Number(r.amountKurus),
      description: String(r.description), createdAt: String(r.createdAt),
    })),
  };
}

export async function listWalletTopUps(companyId?: string) {
  const db = database();
  const query = companyId
    ? db.prepare(`SELECT t.*,c."name" AS companyName FROM "CompanyWalletTopUpRequest" t JOIN "Company" c ON c."id"=t."companyId" WHERE t."companyId"=?1 ORDER BY t."createdAt" DESC LIMIT 100`).bind(companyId)
    : db.prepare(`SELECT t.*,c."name" AS companyName FROM "CompanyWalletTopUpRequest" t JOIN "Company" c ON c."id"=t."companyId" ORDER BY CASE t."status" WHEN 'PENDING' THEN 0 ELSE 1 END,t."createdAt" DESC LIMIT 300`);
  const result = await query.all<Row>();
  return result.results.map((r) => ({
    id: String(r.id), companyId: String(r.companyId), companyName: String(r.companyName),
    amountKurus: Number(r.amountKurus), paymentReference: String(r.paymentReference),
    note: r.note ? String(r.note) : "", status: String(r.status),
    adminNote: r.adminNote ? String(r.adminNote) : "", createdAt: String(r.createdAt),
  }));
}

export async function submitWalletTopUp(input: {
  companyId: string; userId: string; amountKurus: number; paymentReference: string; note: string;
}) {
  const db = database();
  const now = new Date().toISOString();
  const id = "wtu" + crypto.randomUUID().replace(/-/g, "");
  await db.prepare(`INSERT INTO "CompanyWalletTopUpRequest" ("id","companyId","userId","amountKurus","paymentReference","note","status","createdAt") VALUES (?1,?2,?3,?4,?5,?6,'PENDING',?7)`)
    .bind(id, input.companyId, input.userId, input.amountKurus, input.paymentReference, input.note || null, now).run();
  return id;
}

/** Conditional status claim + ledger insert in one D1 transaction; a repeated admin click cannot credit twice. */
export async function decideWalletTopUp(input: { id: string; adminId: string; approve: boolean; note: string }) {
  const db = database();
  const now = new Date().toISOString();
  const next = input.approve ? "APPROVED" : "REJECTED";
  const update = db.prepare(`UPDATE "CompanyWalletTopUpRequest" SET "status"=?2,"adminNote"=?3,"decidedById"=?4,"decidedAt"=?5 WHERE "id"=?1 AND "status"='PENDING'`)
    .bind(input.id, next, input.note || null, input.adminId, now);
  if (!input.approve) {
    const result = await update.run();
    return Number(result.meta.changes || 0) === 1;
  }
  const ledger = db.prepare(`INSERT INTO "CompanyWalletTransaction" ("id","companyId","type","amountKurus","description","referenceId","createdById","createdAt")
    SELECT ?2,"companyId",'TOPUP',"amountKurus",'Onaylı cüzdan yüklemesi: ' || "paymentReference",?1,?3,?4
    FROM "CompanyWalletTopUpRequest" WHERE "id"=?1 AND "status"='APPROVED' AND "decidedById"=?3 AND NOT EXISTS (SELECT 1 FROM "CompanyWalletTransaction" WHERE "type"='TOPUP' AND "referenceId"=?1)`)
    .bind(input.id, "wtx" + crypto.randomUUID().replace(/-/g, ""), input.adminId, now);
  await db.batch([update, ledger]);
  const check = await db.prepare('SELECT 1 AS ok FROM "CompanyWalletTransaction" WHERE "type"=\'TOPUP\' AND "referenceId"=?1').bind(input.id).first<Row>();
  return Boolean(check);
}

/** Debits only if the current ledger balance covers the charge; insert is idempotent by reference. */
export async function debitCompanyWallet(input: { companyId: string; amountKurus: number; campaignId: string; description: string; actorId: string }) {
  if (!Number.isSafeInteger(input.amountKurus) || input.amountKurus <= 0) throw new Error("Geçersiz reklam tutarı.");
  const db = database();
  const now = new Date().toISOString();
  const result = await db.prepare(`INSERT INTO "CompanyWalletTransaction" ("id","companyId","type","amountKurus","description","referenceId","createdById","createdAt")
    SELECT ?1,?2,'AD_DEBIT',-?3,?4,?5,?6,?7
    WHERE COALESCE((SELECT SUM("amountKurus") FROM "CompanyWalletTransaction" WHERE "companyId"=?2),0) >= ?3
    ON CONFLICT("type","referenceId") DO NOTHING`)
    .bind("wtx" + crypto.randomUUID().replace(/-/g, ""), input.companyId, input.amountKurus, input.description, input.campaignId, input.actorId, now).run();
  if (Number(result.meta.changes || 0) === 1) return true;
  const existing = await db.prepare('SELECT 1 AS ok FROM "CompanyWalletTransaction" WHERE "type"=\'AD_DEBIT\' AND "referenceId"=?1').bind(input.campaignId).first<Row>();
  if (existing) return true;
  throw new Error("Cüzdan bakiyesi yetersiz veya reklam ücreti tahsil edilemedi.");
}

export async function listAdPlacementPrices() {
  const db = database();
  const rows = await db.prepare('SELECT "placement","pricePerDayKurus" FROM "AdPlacementPrice"').all<Row>();
  const prices = new Map(rows.results.map((r) => [String(r.placement), Number(r.pricePerDayKurus)]));
  return COMPANY_AD_SLOTS.map((placement) => ({ placement, pricePerDayKurus: prices.get(placement) ?? 0 }));
}

export async function saveAdPlacementPrice(input: { placement: string; pricePerDayKurus: number; adminId: string }) {
  if (!(COMPANY_AD_SLOTS as readonly string[]).includes(input.placement) || !Number.isSafeInteger(input.pricePerDayKurus) || input.pricePerDayKurus < 0 || input.pricePerDayKurus > 100000000) {
    throw new Error("Reklam alanı veya günlük ücret geçersiz.");
  }
  await database().prepare(`INSERT INTO "AdPlacementPrice" ("placement","pricePerDayKurus","updatedById","updatedAt") VALUES (?1,?2,?3,?4)
    ON CONFLICT("placement") DO UPDATE SET "pricePerDayKurus"=excluded."pricePerDayKurus","updatedById"=excluded."updatedById","updatedAt"=excluded."updatedAt"`)
    .bind(input.placement, input.pricePerDayKurus, input.adminId, new Date().toISOString()).run();
}

export async function refundCompanyWalletDebit(input: { companyId: string; amountKurus: number; referenceId: string; actorId: string; description: string }) {
  await database().prepare(`INSERT INTO "CompanyWalletTransaction" ("id","companyId","type","amountKurus","description","referenceId","createdById","createdAt")
    VALUES (?1,?2,'REFUND',?3,?4,?5,?6,?7) ON CONFLICT("type","referenceId") DO NOTHING`)
    .bind("wtx" + crypto.randomUUID().replace(/-/g, ""), input.companyId, input.amountKurus, input.description, input.referenceId, input.actorId, new Date().toISOString()).run();
}
