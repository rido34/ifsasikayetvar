ALTER TABLE "Complaint" ADD COLUMN "isSample" BOOLEAN NOT NULL DEFAULT 0;
CREATE INDEX "Complaint_status_isSample_idx" ON "Complaint"("status", "isSample");
