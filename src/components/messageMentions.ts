/**
 * Mentions in message text: `@` and a login name, and in channels `@channel` (all members) and `@here` (those
 * connected). The `@` begins a word: not after a letter, digit, `.`, `_`, `-`, `@` or `/`, so addresses and
 * paths are no mentions. A `.`, `_` or `-` at the end belongs to the sentence, unless it is part of the own
 * login name. Code is never searched: callers pass text outside code.
 */
const mention = /(?<![\p{L}\p{N}._@/-])@([A-Za-z0-9][A-Za-z0-9._-]{1,31})(?![A-Za-z0-9._-])/gu;

/** Names that mention everybody in a channel. */
export const everybody: readonly string[] = ['channel', 'here'];

export type MentionPart = { text: string } | { name: string; mine: boolean };

/**
 * Splits text into plain parts and mentions.
 * @param me The own login name: its mentions are `mine`.
 * @param channel In a channel `@channel` and `@here` are `mine` too.
 */
export function splitMentions(text: string, me?: string, channel = false): MentionPart[] {
  const own = me?.toLowerCase();
  const parts: MentionPart[] = [];
  let at = 0;
  for (const match of text.matchAll(mention)) {
    const typed = match[1] ?? '';
    const lower = typed.toLowerCase();
    const name = lower === own ? typed : typed.replace(/[._-]+$/u, '');
    if (name.length < 2) continue;
    const start = match.index;
    if (start > at) parts.push({ text: text.slice(at, start) });
    const key = name.toLowerCase();
    parts.push({ name, mine: key === own || (channel && everybody.includes(key)) });
    at = start + 1 + name.length;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}
