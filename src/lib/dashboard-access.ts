/** Public previews never load private rows without a verified session. */
export async function loadPrivateRows<T>(userId: string | null, load: () => Promise<T[]>): Promise<T[]> {
  return userId ? load() : [];
}
