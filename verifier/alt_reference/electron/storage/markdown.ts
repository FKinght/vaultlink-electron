import { Notice } from '../notice'
// Tokens are Unicode sequences. Variation selectors, skin tones and joiners are
// significant, as are the original spelling and line endings of unrelated text.
const token = /(^|[\s,，。;；(（])#([\p{L}\p{M}\p{N}\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200D_-]+)/gu

export const fold = (s: string) => s.normalize('NFC').toLowerCase()
export const titleOf = (id: string) => id.slice(id.lastIndexOf('/') + 1)

export function readTags(body: string): string[] {
  const tags = new Set<string>()
  for (const m of body.matchAll(token)) tags.add(m[2].normalize('NFC'))
  return [...tags]
}

export function changeTag(body: string, raw: string, add: boolean): string {
  const tag = raw.trim().replace(/^#/, '').normalize('NFC')
  if (!tag || tag.length > 64 || readTags('#' + tag)[0] !== tag) {
    throw new Notice('标签可含文字、数字、表情、下划线和短横线，最多 64 个字符。')
  }
  if (!add) {
    return body.replace(token, (all, prefix, value) =>
      value.normalize('NFC') === tag ? prefix : all)
  }
  if (readTags(body).includes(tag)) return body
  const eol = body.includes('\r\n') ? '\r\n' : '\n'
  const ending = body.endsWith(eol) ? eol : ''
  return body.slice(0, body.length - ending.length) + (body ? eol : '') + '#' + tag + ending
}

// Locate the path spans in the original UTF-16 string. Suffixes, brackets,
// aliases, .md spelling and surrounding spaces never enter the replacement.
function* spans(body: string) {
  for (const match of body.matchAll(/\[\[([^\[\]\n\r]+)\]\]/gu)) {
    const text = match[1].split(/[|#]/u, 1)[0]
    const id = text.trim().replace(/\.md$/i, '')
    if (!id) continue
    const start = match.index + 2 + text.length - text.trimStart().length
    yield { id, start, end: start + id.length }
  }
}

export function targets(body: string) {
  return Array.from(spans(body), token => token.id)
}

export function retarget(body: string, matches: (path: string) => boolean, next: string) {
  let cursor = 0
  const output: string[] = []
  for (const { start, end, id } of spans(body)) {
    if (!matches(id)) continue
    output.push(body.slice(cursor, start), next)
    cursor = end
  }
  output.push(body.slice(cursor))
  return output.join('')
}
