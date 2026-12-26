/**
 * The formatting of messages: a subset of Markdown, with Markdown's meanings (CommonMark, and
 * strike-through as GitHub writes it). Parsing only; nothing here builds HTML, and what is not
 * understood stays text exactly as typed.
 *
 * Blocks, each starting at the beginning of a line: fenced code (``` or ~~~, three or more, with an
 * optional language), quotes (>), bulleted lists (-, *, •) and numbered lists (1. or 1)). Everything
 * else is paragraphs, separated by empty lines.
 *
 * Inline: `code` (any number of backticks, closed by as many; it may continue on the next lines of
 * a paragraph), and within one line **bold** or __bold__, *italic* or _italic_, ~~strike~~ or
 * ~strike~, [text](address) and bare web addresses. A marker counts only at the edge of a word, so
 * snake_case, 2*3*4 and a lone * stay as they are. Links accept https, http and mailto only.
 */

export type Inline =
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'strong' | 'em' | 'strike'; children: Inline[] }
  | { kind: 'link'; href: string; children: Inline[] };

export type Block =
  | { kind: 'paragraph'; lines: Inline[][] }
  | { kind: 'code'; text: string; language?: string }
  | { kind: 'quote'; lines: Inline[][] }
  | { kind: 'list'; ordered: boolean; start: number; items: Inline[][] };

/** The start of a fence: three or more backticks or tildes. */
const fenceStart = /^(`{3,}|~{3,})/u;
/** A language after the opening fence: one word, as Markdown's info string usually is. */
const languageWord = /^[\p{L}\p{N}_+#.-]+$/u;
const quoteLine = /^>\s?/u;
const bulletLine = /^\s*[-*•]\s+/u;
const numberLine = /^\s*(\d{1,9})[.)]\s+/u;

/** The blocks of a message. */
export function parseMessage(text: string): Block[] {
  const lines = text.replace(/\r\n?/gu, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? '';
    if (line.trim() === '') {
      i++;
      continue;
    }
    const code = codeBlock(lines, i);
    if (code) {
      blocks.push(
        code.language
          ? { kind: 'code', text: code.text, language: code.language }
          : { kind: 'code', text: code.text },
      );
      i = code.next;
      continue;
    }
    if (quoteLine.test(line)) {
      const taken = takeWhile(lines, i, (l) => quoteLine.test(l));
      blocks.push({
        kind: 'quote',
        lines: taken.map((l) => parseInline(l.replace(quoteLine, ''))),
      });
      i += taken.length;
      continue;
    }
    if (bulletLine.test(line)) {
      const taken = takeWhile(lines, i, (l) => bulletLine.test(l));
      blocks.push({
        kind: 'list',
        ordered: false,
        start: 1,
        items: taken.map((l) => parseInline(l.replace(bulletLine, ''))),
      });
      i += taken.length;
      continue;
    }
    const number = numberLine.exec(line);
    if (number) {
      const taken = takeWhile(lines, i, (l) => numberLine.test(l));
      blocks.push({
        kind: 'list',
        ordered: true,
        start: Number(number[1]),
        items: taken.map((l) => parseInline(l.replace(numberLine, ''))),
      });
      i += taken.length;
      continue;
    }
    const taken = takeWhile(lines, i, (_, at) => at === i || !startsBlock(lines, at));
    blocks.push({ kind: 'paragraph', lines: paragraphLines(taken) });
    i += taken.length;
  }
  return blocks;
}

/** The text without its markers: for one-line previews and other places without formatting. */
export function plainMessage(text: string): string {
  return parseMessage(text)
    .flatMap((block) => {
      switch (block.kind) {
        case 'code':
          return [block.text];
        case 'paragraph':
        case 'quote':
          return block.lines.map(plainInline);
        case 'list':
          return block.items.map((item, n) =>
            block.ordered ? `${block.start + n}. ${plainInline(item)}` : `• ${plainInline(item)}`,
          );
      }
    })
    .join('\n');
}

function plainInline(parts: Inline[]): string {
  return parts
    .map((part) => ('children' in part ? plainInline(part.children) : part.text))
    .join('');
}

function takeWhile(lines: string[], from: number, keep: (line: string, at: number) => boolean) {
  const taken: string[] = [];
  for (let at = from; at < lines.length; at++) {
    const line = lines[at] ?? '';
    if (line.trim() === '' || !keep(line, at)) break;
    taken.push(line);
  }
  return taken;
}

function startsBlock(lines: string[], at: number) {
  const line = lines[at] ?? '';
  return (
    quoteLine.test(line) ||
    bulletLine.test(line) ||
    numberLine.test(line) ||
    codeBlock(lines, at) !== null
  );
}

/**
 * A fenced code block from this line, as Markdown reads it: three or more backticks (or tildes)
 * open it, a line with at least as many of the same close it. One word after the opening fence is
 * the language (```cs). As chat programs read it, other text after the opening fence is code, and
 * a closing fence may end the last line of code (```ls -la```). Without a closing fence it is no
 * block.
 */
function codeBlock(
  lines: string[],
  from: number,
): { text: string; language?: string; next: number } | null {
  const first = (lines[from] ?? '').trimStart();
  const opening = fenceStart.exec(first)?.[1];
  if (!opening) return null;
  const marker = opening[0] ?? '`';
  const rest = first.slice(opening.length);
  // Markdown: a backtick fence has no backticks after it; ``x`` is inline code, not a fence.
  if (marker === '`' && rest.includes('`') && closingRun(rest.trimEnd(), marker) < opening.length) {
    return null;
  }
  const sameLine = closingRun(rest.trimEnd(), marker);
  if (sameLine >= opening.length && rest.trimEnd().length > sameLine) {
    return { text: rest.trimEnd().slice(0, -sameLine), next: from + 1 };
  }
  const info = rest.trim();
  const language = languageWord.test(info) ? info : undefined;
  const body = info === '' || language ? [] : [rest];
  for (let at = from + 1; at < lines.length; at++) {
    const line = (lines[at] ?? '').trimEnd();
    const run = closingRun(line, marker);
    if (run >= opening.length) {
      const before = line.slice(0, -run);
      if (before.trim() !== '') body.push(before);
      return { text: body.join('\n'), language, next: at + 1 };
    }
    body.push(lines[at] ?? '');
  }
  return null;
}

/** How many of the fence character end the line. */
function closingRun(line: string, marker: string) {
  let run = 0;
  while (run < line.length && line[line.length - 1 - run] === marker) run++;
  return run;
}

/**
 * The lines of a paragraph. Inline code may continue on the next lines, as in Markdown: its line
 * breaks become spaces. Everything else stays within its line.
 */
function paragraphLines(taken: string[]): Inline[][] {
  const lines: Inline[][] = [[]];
  for (const part of parseInline(taken.join('\n'))) {
    if (part.kind !== 'text') {
      lines[lines.length - 1]?.push(part);
      continue;
    }
    part.text.split('\n').forEach((piece, n) => {
      if (n > 0) lines.push([]);
      if (piece) lines[lines.length - 1]?.push({ kind: 'text', text: piece });
    });
  }
  return lines;
}

// Inline

const wordCharacter = /[\p{L}\p{N}]/u;
const space = /\s/u;
const markers = ['**', '__', '~~', '*', '_', '~'] as const;
const kindOf = {
  '**': 'strong',
  __: 'strong',
  '*': 'em',
  _: 'em',
  '~~': 'strike',
  '~': 'strike',
} as const;

/** Web addresses with `http://`, `https://` or `www.` at the start. */
const address = /(?:https?:\/\/|www\.)[^\s<>"]+/iuy;
/** Characters that rather end the sentence than belong to the address. */
const trailing = /[.,;:!?'"*_~]+$/u;
const markdownLink = /\[([^\]\n]+)\]\(([^)\s]+)\)/uy;

/** Deeper than this, markers stay text: nobody formats that deep, and it bounds the work. */
const deepest = 4;

/** The inline parts of one line. */
export function parseInline(line: string, depth = 0, links = true): Inline[] {
  const parts: Inline[] = [];
  let text = '';
  const flush = () => {
    if (text) parts.push({ kind: 'text', text });
    text = '';
  };
  let i = 0;
  while (i < line.length) {
    const character = line[i] ?? '';
    const before = i === 0 ? '' : (line[i - 1] ?? '');

    if (character === '`') {
      const span = codeSpan(line, i);
      if (span) {
        flush();
        parts.push({ kind: 'code', text: span.text });
        i = span.next;
        continue;
      }
      // A run of backticks that closes nothing is text, all of it.
      const run = backticks(line, i);
      text += line.slice(i, i + run);
      i += run;
      continue;
    }

    if (links && character === '[') {
      markdownLink.lastIndex = i;
      const match = markdownLink.exec(line);
      const href = match ? linkTarget(match[2] ?? '') : null;
      if (match && href) {
        flush();
        parts.push({ kind: 'link', href, children: parseInline(match[1] ?? '', depth + 1, false) });
        i += match[0].length;
        continue;
      }
    }

    if (
      links &&
      !wordCharacter.test(before) &&
      (character === 'h' || character === 'H' || character === 'w' || character === 'W')
    ) {
      const found = bareAddress(line, i);
      if (found) {
        flush();
        parts.push({
          kind: 'link',
          href: found.href,
          children: [{ kind: 'text', text: found.text }],
        });
        i += found.text.length;
        continue;
      }
    }

    if (depth < deepest && opens(line, i)) {
      const marker = markers.find((m) => line.startsWith(m, i));
      const end = marker ? closing(line, i + marker.length, marker) : -1;
      if (marker && end > 0) {
        flush();
        parts.push({
          kind: kindOf[marker],
          children: parseInline(line.slice(i + marker.length, end), depth + 1, links),
        });
        i = end + marker.length;
        continue;
      }
    }

    text += character;
    i++;
  }
  flush();
  return parts;
}

/**
 * Inline code as Markdown reads it: a run of backticks up to the next run of the same length. Line
 * breaks inside become spaces, and one space at each end goes when both are there.
 */
function codeSpan(line: string, at: number): { text: string; next: number } | null {
  const run = backticks(line, at);
  for (let end = line.indexOf('`', at + run); end >= 0;) {
    const closing = backticks(line, end);
    if (closing === run) {
      let text = line.slice(at + run, end).replace(/\n/gu, ' ');
      if (text.trim() === '') return null;
      if (text.length > 2 && text.startsWith(' ') && text.endsWith(' ')) text = text.slice(1, -1);
      return { text, next: end + run };
    }
    end = line.indexOf('`', end + closing);
  }
  return null;
}

function backticks(line: string, at: number) {
  let run = 0;
  while (line[at + run] === '`') run++;
  return run;
}

/** A marker opens at the start of a word: not after a letter or digit, and not before a space. */
function opens(line: string, at: number) {
  const marker = markers.find((m) => line.startsWith(m, at));
  if (!marker) return false;
  const before = at === 0 ? '' : (line[at - 1] ?? '');
  const after = line[at + marker.length] ?? '';
  return !wordCharacter.test(before) && after !== '' && !space.test(after);
}

/** The same marker at the end of a word, after something that is not a space. */
function closing(line: string, from: number, marker: string) {
  const lineEnd = line.indexOf('\n', from);
  for (let at = line.indexOf(marker, from); at > from; at = line.indexOf(marker, at + 1)) {
    if (lineEnd >= 0 && at > lineEnd) break;
    const before = line[at - 1] ?? '';
    const after = line[at + marker.length] ?? '';
    if (space.test(before) || wordCharacter.test(after)) continue;
    // A single marker is no end inside a double one: `*a**` closes nothing.
    if (after === marker[0] || (marker.length === 1 && before === marker)) continue;
    return at;
  }
  return -1;
}

function bareAddress(line: string, at: number) {
  address.lastIndex = at;
  const match = address.exec(line);
  if (!match) return null;
  let text = match[0].replace(trailing, '');
  // A closing bracket belongs to the address only when the address opened it too.
  while (text.endsWith(')') && count(text, '(') < count(text, ')')) {
    text = text.slice(0, -1).replace(trailing, '');
  }
  const href = /^www\./iu.test(text) ? `https://${text}` : text;
  return isWebAddress(href) ? { text, href } : null;
}

const count = (text: string, character: string) => text.split(character).length - 1;

function isWebAddress(href: string) {
  try {
    const { protocol, hostname } = new URL(href);
    return (protocol === 'https:' || protocol === 'http:') && hostname.includes('.');
  } catch {
    return false;
  }
}

/** The target of [text](address): web addresses and mailto only; anything else is no link. */
function linkTarget(target: string): string | null {
  if (isWebAddress(target)) return target;
  try {
    const url = new URL(target);
    return url.protocol === 'mailto:' && url.pathname.includes('@') ? target : null;
  } catch {
    return null;
  }
}
