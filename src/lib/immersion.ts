export const LEVELS = ['Standard', 'Focus', 'Ambient'] as const
export type Level = typeof LEVELS[number]

export function nextLevel(level: Level): Level {
  return LEVELS[(LEVELS.indexOf(level) + 1) % LEVELS.length]
}

/** Automatic hiding affects controls only. Explicit Focus and Ambient also hide content. */
export function visibility(level: Level, idle: boolean, panel: boolean) {
  return {
    controls: panel || (level === 'Standard' && !idle),
    timer: panel || level !== 'Ambient',
    quote: panel || level === 'Standard',
  }
}
