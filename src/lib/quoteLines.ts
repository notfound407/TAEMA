/** Keep complete sentences together, descending to finer breaks only for oversized parts. */
export function quoteLines(text: string, limit: number, width: (s: string) => number): string[] {
  const graphemes = (s: string) => Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s), g => g.segment)
  function layout(value: string, level: number): string[] {
    if (width(value) <= limit) return [value]
    const parts = level === 0 ? value.split(/(?<=[。！？!?])(?![」』”])|(?<=\.)(?=\s)/u)
      : level === 1 ? value.split(/(?<=[，,])(?![」』”])/u)
      : graphemes(value)
    const result: string[] = []
    let line = ''
    for (const part of parts) {
      if (line && width(line + part) > limit) {
        if (level === 2 && /^[，。！？、」』）,.!?]/u.test(part)) {
          const units = graphemes(line)
          const last = units.pop()
          if (units.length && last && width(last + part) <= limit) {
            result.push(units.join(''))
            line = last
          } else {
            result.push(line)
            line = ''
          }
        } else {
          result.push(line)
          line = ''
        }
      }
      if (level < 2 && width(part) > limit) result.push(...layout(part, level + 1))
      else line += part
    }
    if (line) result.push(line)
    return result
  }
  return layout(text, 0)
}
