import type { SeededRandom } from './seededRandom';

export function selectWeightedItem<T>(
  items: readonly T[],
  getWeight: (item: T) => number,
  rng: SeededRandom
): T | null {
  if (items.length === 0) return null;

  let totalWeight = 0;
  const weights: number[] = [];
  for (const item of items) {
    const w = Math.max(0, getWeight(item));
    weights.push(w);
    totalWeight += w;
  }

  if (totalWeight <= 0) return null;

  let roll = rng.nextFloat() * totalWeight;
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i]!;
    if (roll <= 0) {
      return items[i]!;
    }
  }
  return items[items.length - 1] ?? null;
}
