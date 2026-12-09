ALTER TABLE "Complaint" ADD COLUMN "promotionUntil" DATETIME;
CREATE INDEX "Complaint_status_promotionUntil_idx" ON "Complaint"("status", "promotionUntil");
