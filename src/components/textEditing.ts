import type { ClipboardEvent, KeyboardEvent } from 'react';

/**
 * Editing help for fields where people write messages: shortcuts that format the selection, a
 * pasted web address that turns the selection into a link, and lists that continue on a new line.
 * The rules are pure functions on the text and the selection; `applyEdit` puts their result into a
 * field so that the browser's undo still works.
 */

/** A change of a text: `insert` replaces `from` to `to`; afterwards `selection` is selected. */
export interface TextEdit {
  from: number;
  to: number;
  insert: string;
  selection: readonly [number, number];
}

/** The markers of the shortcuts: Markdown's, as `MessageText` reads them. */
export const formatMarkers = { bold: '**', italic: '_', strike: '~~', code: '`' } as const;
export type FormatKind = keyof typeof formatMarkers;

/**
 * Wraps the selection in the marker of `kind`, or unwraps it if it is wrapped already. Without a
 * selection the markers are inserted with the caret between them. Spaces at the edges of the
 * selection stay outside, since a marker before a space would not count.
 */
export function toggleFormat(text: string, start: number, end: number, kind: FormatKind): TextEdit {
  const marker = formatMarkers[kind];
  const chosen = text.slice(start, end);
  const lead = chosen.length - chosen.trimStart().length;
  const tail = chosen.length - chosen.trimEnd().length;
  const from = start + lead;
  const to = Math.max(from, end - tail);
  const inner = text.slice(from, to);
  const m = marker.length;

  // The selection with its markers, or the markers right outside it.
  if (inner.length >= 2 * m && inner.startsWith(marker) && inner.endsWith(marker)) {
    const bare = inner.slice(m, -m);
    return { from, to, insert: bare, selection: [from, from + bare.length] };
  }
  if (from >= m && text.slice(from - m, from) === marker && text.slice(to, to + m) === marker) {
    return { from: from - m, to: to + m, insert: inner, selection: [from - m, to - m] };
  }
  return {
    from,
    to,
    insert: `${marker}${inner}${marker}`,
    selection: inner ? [from + m, to + m] : [from + m, from + m],
  };
}

/** A pasted web address over selected text that is no address: the selection becomes a link. */
export function linkSelection(
  text: string,
  start: number,
  end: number,
  pasted: string,
): TextEdit | null {
  const address = pasted.trim();
  const chosen = text.slice(start, end);
  if (!chosen.trim() || chosen.includes('\n') || /[[\]]/u.test(chosen)) return null;
  if (!/^(?:https?:\/\/|mailto:)\S+$/iu.test(address) || isAddress(chosen.trim())) return null;
  const insert = `[${chosen}](${address})`;
  return {
    from: start,
    to: end,
    insert,
    selection: [start + insert.length, start + insert.length],
  };
}

const isAddress = (text: string) => /^(?:https?:\/\/|www\.|mailto:)/iu.test(text);

const listItem = /^(\s*)(?:([-*•])|(\d{1,9})([.)]))(\s+)(.*)$/u;

/**
 * A new line in a list item (Shift+Enter): the next item, numbered one higher. In an empty item the
 * marker goes away instead, which ends the list. Elsewhere `null`: an ordinary line break.
 */
export function continueList(text: string, start: number, end: number): TextEdit | null {
  if (start !== end) return null;
  const lineStart = text.lastIndexOf('\n', start - 1) + 1;
  const lineEnd = text.indexOf('\n', start);
  const line = text.slice(lineStart, lineEnd === -1 ? text.length : lineEnd);
  const match = listItem.exec(line);
  if (!match || start - lineStart < line.length - (match[6] ?? '').length) return null;
  const [, indent = '', bullet, number, close, gap = ' ', rest = ''] = match;
  if (rest.trim() === '' && start === lineStart + line.length) {
    return { from: lineStart, to: start, insert: '', selection: [lineStart, lineStart] };
  }
  const next = bullet ?? `${Number(number) + 1}${close ?? '.'}`;
  const insert = `\n${indent}${next}${gap}`;
  return {
    from: start,
    to: end,
    insert,
    selection: [start + insert.length, start + insert.length],
  };
}

/**
 * Puts an edit into the field. `insertText` keeps the browser's undo and raises the change event as
 * typing does; where it is missing, `setText` receives the whole new text.
 */
export function applyEdit(
  field: HTMLTextAreaElement,
  edit: TextEdit,
  setText: (text: string) => void,
) {
  field.focus();
  field.setSelectionRange(edit.from, edit.to);
  const inserted =
    typeof document.execCommand === 'function' &&
    document.execCommand('insertText', false, edit.insert);
  if (!inserted || field.value.slice(edit.from, edit.from + edit.insert.length) !== edit.insert) {
    const value = field.value;
    setText(value.slice(0, edit.from) + edit.insert + value.slice(edit.to));
  }
  // After React has written the text when it came through setText.
  queueMicrotask(() => field.setSelectionRange(...edit.selection));
}

const shortcuts: Record<string, FormatKind> = { b: 'bold', i: 'italic', e: 'code' };

/** The format of a shortcut: Ctrl or ⌘ with B, I or E; with Shift and X, strike-through. */
export function shortcutFormat(event: {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}): FormatKind | null {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return null;
  const key = event.key.toLowerCase();
  if (event.shiftKey) return key === 'x' ? 'strike' : null;
  return shortcuts[key] ?? null;
}

/**
 * The keys of a message field: formatting shortcuts, and Shift+Enter in a list. @returns whether it
 * handled the key; then the caller does nothing more with it.
 */
export function editingKeyDown(
  event: KeyboardEvent<HTMLTextAreaElement>,
  setText: (text: string) => void,
): boolean {
  const field = event.currentTarget;
  if (event.nativeEvent.isComposing) return false;
  const { value, selectionStart: start, selectionEnd: end } = field;
  const kind = shortcutFormat(event);
  const edit = kind
    ? toggleFormat(value, start, end, kind)
    : event.key === 'Enter' && event.shiftKey && !event.ctrlKey && !event.metaKey
      ? continueList(value, start, end)
      : null;
  if (!edit) return false;
  event.preventDefault();
  applyEdit(field, edit, setText);
  return true;
}

/** A pasted web address over selected text makes it a link. @returns whether it handled the paste. */
export function editingPaste(
  event: ClipboardEvent<HTMLTextAreaElement>,
  setText: (text: string) => void,
): boolean {
  const field = event.currentTarget;
  const pasted = event.clipboardData.getData('text/plain');
  const edit = linkSelection(field.value, field.selectionStart, field.selectionEnd, pasted);
  if (!edit) return false;
  event.preventDefault();
  applyEdit(field, edit, setText);
  return true;
}
