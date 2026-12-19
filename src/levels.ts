// The levels in play order. Each level is a map file at public/levels/<name>.json.
// After the last level the ending scene plays.
export const LEVELS = ['level-1', 'level-2', 'level-3', 'boss'];

export function nextLevel(level: string): string | undefined {
  return LEVELS[LEVELS.indexOf(level) + 1];
}

export function isBossLevel(level: string) {
  return level.startsWith('boss');
}
