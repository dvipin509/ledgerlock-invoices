const tails = new Map<string, Promise<void>>();

export async function withShopLock<T>(
  shopId: string,
  work: () => Promise<T>,
): Promise<T> {
  const previous = tails.get(shopId) ?? Promise.resolve();
  let release: () => void = () => undefined;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  tails.set(
    shopId,
    previous.then(() => current),
  );
  await previous;
  try {
    return await work();
  } finally {
    release();
  }
}
