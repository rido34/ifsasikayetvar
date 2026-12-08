import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Tüm sayfalar dinamik olduğundan artımlı önbellek (R2) kullanılmaz; böylece ek bir R2 kovası gerekmez.
export default defineCloudflareConfig();
