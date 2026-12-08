import { currentUser } from "@/lib/session";
import { myMeToos } from "@/lib/rawdb";

/** Liste sayfalarında bakanın "Bana da oldu" oyları (tek seferde). Giriş yoksa boş küme. */
export async function meTooViewer(ids: string[]) {
  const user = await currentUser();
  return { user, mine: user ? await myMeToos(user.id, ids) : new Set<string>() };
}
