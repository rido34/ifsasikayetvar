import { photoLimit } from "@/lib/media";
import { isVerified } from "@/lib/verified";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { uploadsEnabled } from "@/lib/storage";
import { canInteract } from "@/lib/access";
import { turnstileSiteKey } from "@/lib/turnstile";
import ComplaintQuickLaunch from "@/components/ComplaintQuickLaunch";

export default async function ComplaintQuickLaunchServer() {
  const user = await currentUser();
  const categories = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return (
    <ComplaintQuickLaunch
      categories={categories}
      uploadsEnabled={uploadsEnabled()}
      siteKey={turnstileSiteKey()}
      defaultAnonymous={!user || !!user.anonymousDefault}
      maxPhotos={photoLimit(isVerified(user?.verifiedUntil))}
      guestMode={!user}
      canWrite={!user || canInteract(user)}
    />
  );
}
