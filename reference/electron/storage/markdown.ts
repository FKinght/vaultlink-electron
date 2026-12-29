import { Notice } from '../notice'
// Tokens are Unicode sequences. Variation selectors, skin tones and joiners are
// significant, as are the original spelling and line endings of unrelated text.
const token = /(^|[\s,，。;；(（])#([\p{L}\p{M}\p{N}\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200D_-]+)/gu
const link = /\[\[([^\[\]\r\n#|]+)(#[^\[\]\r\n|]*)?(\|[^\[\]\r\n]*)?\]\]/gu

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

export function targets(body: string): string[] {
  return Array.from(body.matchAll(link), m => m[1].trim().replace(/\.md$/i, ''))
}

// Rewriting uses the pre-move resolver. In particular, a bare stem may be
// ambiguous even though a qualified path with that stem resolves to a file.
export function retarget(body: string, pointsHere: (id: string) => boolean, next: string) {
  return body.replace(link, (match, path: string, anchor = '', alias = '') => {
    const name = path.trim()
    const ext = name.match(/\.md$/i)?.[0] ?? ''
    if (!pointsHere(name.slice(0, name.length - ext.length))) return match
    const left = path.slice(0, path.length - path.trimStart().length)
    const right = path.slice(path.trimEnd().length)
    return '[[' + left + next + ext + right + anchor + alias + ']]'
  })
}
