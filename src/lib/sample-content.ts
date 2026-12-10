/** Demo/AI sample complaints are display-only, never interactive consumer records. */
export function canInteractWithComplaint(isSample: boolean): boolean {
  return !isSample;
}
