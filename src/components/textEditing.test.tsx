import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Composer, continueList, linkSelection, shortcutFormat, toggleFormat } from '../index.ts';

/** The text after an edit, with [ and ] around the selection. */
function apply(text: string, edit: ReturnType<typeof toggleFormat> | null) {
  if (!edit) return null;
  const value = text.slice(0, edit.from) + edit.insert + text.slice(edit.to);
  const [start, end] = edit.selection;
  return `${value.slice(0, start)}[${value.slice(start, end)}]${value.slice(end)}`;
}

/** Text with [ and ] marking the selection, as [text, start, end]. */
function selected(marked: string): [string, number, number] {
  const start = marked.indexOf('[');
  const end = marked.indexOf(']') - 1;
  return [marked.replace('[', '').replace(']', ''), start, end];
}

describe('toggleFormat', () => {
  it.each([
    ['say [hello] now', 'bold', 'say **[hello]** now'],
    ['say [hello] now', 'italic', 'say _[hello]_ now'],
    ['say [hello] now', 'strike', 'say ~~[hello]~~ now'],
    ['say [hello] now', 'code', 'say `[hello]` now'],
    ['say [hello ]now', 'bold', 'say **[hello]** now'],
    ['say []now', 'bold', 'say **[]**now'],
    ['say [**hello**] now', 'bold', 'say [hello] now'],
    ['say **[hello]** now', 'bold', 'say [hello] now'],
  ] as const)('%s with %s gives %s', (marked, kind, expected) => {
    const [text, start, end] = selected(marked);
    expect(apply(text, toggleFormat(text, start, end, kind))).toBe(expected);
  });
});

describe('linkSelection', () => {
  it('makes the selection a link to a pasted address', () => {
    const [text, start, end] = selected('read [the guide] first');
    expect(apply(text, linkSelection(text, start, end, ' https://example.com/g '))).toBe(
      'read [the guide](https://example.com/g)[] first',
    );
  });

  it.each([
    ['read [the guide] first', 'not an address'],
    ['read [] first', 'https://example.com'],
    ['read [https://old.example] first', 'https://example.com'],
    ['read [two\nlines] first', 'https://example.com'],
    ['read [a ]b] first', 'javascript:alert(1)'],
  ])('leaves %s alone with %s', (marked, pasted) => {
    const [text, start, end] = selected(marked);
    expect(linkSelection(text, start, end, pasted)).toBeNull();
  });
});

describe('continueList', () => {
  it.each([
    ['- one[]', '- one\n- []'],
    ['  * one[]', '  * one\n  * []'],
    ['3. three[]', '3. three\n4. []'],
    ['9) nine[]', '9) nine\n10) []'],
    ['intro\n- one[]', 'intro\n- one\n- []'],
    ['- one\n- []', '- one\n[]'],
  ])('%s gives %s', (marked, expected) => {
    const [text, start, end] = selected(marked);
    expect(apply(text, continueList(text, start, end))).toBe(expected);
  });

  it.each(['plain[]', '-[]', '[]- one', '-[ ]one', '- [one]'])(
    'is an ordinary line break in %s',
    (marked) => {
      const [text, start, end] = selected(marked);
      expect(continueList(text, start, end)).toBeNull();
    },
  );
});

describe('shortcutFormat', () => {
  const key = (
    k: string,
    more: Partial<Record<'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey', boolean>> = {},
  ) => ({
    key: k,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    ...more,
  });
  it('knows Ctrl and ⌘ with B, I, E and Shift+X', () => {
    expect(shortcutFormat(key('b', { ctrlKey: true }))).toBe('bold');
    expect(shortcutFormat(key('I', { metaKey: true }))).toBe('italic');
    expect(shortcutFormat(key('e', { ctrlKey: true }))).toBe('code');
    expect(shortcutFormat(key('X', { ctrlKey: true, shiftKey: true }))).toBe('strike');
  });
  it('leaves other keys to the browser', () => {
    expect(shortcutFormat(key('b'))).toBeNull();
    expect(shortcutFormat(key('x', { ctrlKey: true }))).toBeNull(); // Cut.
    expect(shortcutFormat(key('b', { ctrlKey: true, altKey: true }))).toBeNull();
    expect(shortcutFormat(key('i', { ctrlKey: true, shiftKey: true }))).toBeNull(); // Developer tools.
  });
});

describe('Composer editing', () => {
  it('formats the selection with Ctrl+B', async () => {
    render(<Composer label="Message" onSend={vi.fn()} />);
    const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Message' });
    await userEvent.type(field, 'say hello');
    field.setSelectionRange(4, 9);
    await userEvent.keyboard('{Control>}b{/Control}');
    expect(field).toHaveValue('say **hello**');
  });

  it('continues a list on Shift+Enter and sends on Enter', async () => {
    const onSend = vi.fn();
    render(<Composer label="Message" onSend={onSend} />);
    const field = screen.getByRole('textbox', { name: 'Message' });
    await userEvent.type(field, '- one{Shift>}{Enter}{/Shift}two{Enter}');
    expect(onSend).toHaveBeenCalledExactlyOnceWith('- one\n- two');
  });

  it('keeps a draft for each conversation through initialText and onTextChange', async () => {
    const drafts = new Map<string, string>();
    const view = (id: string) => (
      <Composer
        label="Message"
        onSend={vi.fn()}
        resetKey={id}
        initialText={drafts.get(id) ?? ''}
        onTextChange={(text) => drafts.set(id, text)}
      />
    );
    const { rerender } = render(view('a'));
    const field = screen.getByRole('textbox', { name: 'Message' });
    await userEvent.type(field, 'for A');
    rerender(view('b'));
    expect(field).toHaveValue('');
    await userEvent.type(field, 'for B{Enter}');
    expect(drafts.get('b')).toBe('');
    rerender(view('a'));
    expect(field).toHaveValue('for A');
  });
});
