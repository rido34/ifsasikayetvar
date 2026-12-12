-- One-time, narrowly scoped cleanup for demo companies and their complaints.
-- Target is defined only by Company.name beginning with the literal Turkish prefix "Örnek".
-- Run against the production D1 database only after taking a Time Travel bookmark.
-- AdEvent and unrelated company/complaint records are intentionally untouched.
--
-- Execute these statements as one D1 batch (transaction):
DELETE FROM "Comment"
WHERE "complaintId" IN (
  SELECT c."id"
  FROM "Complaint" c
  INNER JOIN "Company" co ON co."id" = c."companyId"
  WHERE co."name" LIKE 'Örnek%'
);

DELETE FROM "Attachment"
WHERE "complaintId" IN (
  SELECT c."id"
  FROM "Complaint" c
  INNER JOIN "Company" co ON co."id" = c."companyId"
  WHERE co."name" LIKE 'Örnek%'
);

DELETE FROM "Complaint"
WHERE "companyId" IN (
  SELECT "id" FROM "Company" WHERE "name" LIKE 'Örnek%'
);

DELETE FROM "Company"
WHERE "name" LIKE 'Örnek%';

-- Complaint-owned rows with declared ON DELETE CASCADE (Reply, Report, MeToo,
-- FirmReminder) are removed by SQLite when their parent Complaint is deleted.
-- AdEvent has no company/complaint foreign key and is deliberately preserved.
