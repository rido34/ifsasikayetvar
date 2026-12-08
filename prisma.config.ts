// Prisma CLI ayarı. D1'de migration SQL'i `prisma migrate diff` ile üretilir (README'ye bakın);
// çalışma anında bağlantı Cloudflare D1 binding'i üzerinden yapılır, DATABASE_URL gerekmez.
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: { url: "file:./prisma/.diff-scratch.db" },
});
