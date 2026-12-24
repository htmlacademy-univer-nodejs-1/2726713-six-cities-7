export function generateRandomValue(lowerLimit: number, upperLimit: number, fractionDigits = 0): number {
  return Number((Math.random() * (upperLimit - lowerLimit) + lowerLimit).toFixed(fractionDigits));
}

export function getRandomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function getRandomItems<T>(items: T[], count = generateRandomValue(1, items.length)): T[] {
  const shuffledItems = [...items];
  const resultLength = Math.min(count, shuffledItems.length);

  for (let i = 0; i < resultLength; i++) {
    const j = i + Math.floor(Math.random() * (shuffledItems.length - i));
    [shuffledItems[i], shuffledItems[j]] = [shuffledItems[j], shuffledItems[i]];
  }

  shuffledItems.length = resultLength;
  return shuffledItems;
}

export function getRandomBoolean(): boolean {
  return Math.random() < 0.5;
}

export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
