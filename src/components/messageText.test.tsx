import { render, screen } from '@testing-library/react';
import { MessageText, parseMessage, plainMessage } from '../index.ts';
import { parseInline } from './messageMarkup.ts';

/** The HTML that a text becomes, to compare whole results. */
const html = (text: string) => render(<MessageText text={text} />).container.innerHTML;

describe('MessageText inline', () => {
  it.each([
    ['*italic*', '<em>italic</em>'],
    ['**bold**', '<strong class="mn-format-strong">bold</strong>'],
    ['__bold__', '<strong class="mn-format-strong">bold</strong>'],
    ['_italic_', '<em>italic</em>'],
    ['~gone~', '<s>gone</s>'],
    ['~~gone~~', '<s>gone</s>'],
    ['`a * b`', '<code class="mn-format-code">a * b</code>'],
    ['**bold _and italic_**', '<strong class="mn-format-strong">bold <em>and italic</em></strong>'],
  ])('formats %s', (text, inner) => {
    expect(html(text)).toBe(`<p class="mn-format-block"><span>${inner}</span></p>`);
  });

  it.each([
    'snake_case_name',
    '2*3*4',
    'a * b * c',
    'a *b without a second marker',
    '*open but never closed',
    '``',
    'mid*word*bold',
    '_ spaced _',
    '**',
  ])('leaves %s as typed', (text) => {
    render(<MessageText text={text} />);
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(document.querySelector('strong, em, s, code')).toBeNull();
  });

  it('keeps markers inside code as they are', () => {
    expect(parseMessage('`*x*` and *y*')).toEqual([
      {
        kind: 'paragraph',
        lines: [
          [
            { kind: 'code', text: '*x*' },
            { kind: 'text', text: ' and ' },
            { kind: 'em', children: [{ kind: 'text', text: 'y' }] },
          ],
        ],
      },
    ]);
  });

  it('makes bare addresses clickable, without the end of the sentence', () => {
    render(<MessageText text="See https://example.com/a_b. And www.example.org!" />);
    const [first, second] = screen.getAllByRole('link');
    expect(first).toHaveAttribute('href', 'https://example.com/a_b');
    expect(first).toHaveTextContent('https://example.com/a_b');
    expect(second).toHaveAttribute('href', 'https://www.example.org');
    for (const link of [first, second]) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  it('keeps a closing bracket only when the address opened one', () => {
    render(
      <MessageText text="(see https://en.wikipedia.org/wiki/Foo_(bar)) and (https://example.com)" />,
    );
    const [first, second] = screen.getAllByRole('link');
    expect(first).toHaveAttribute('href', 'https://en.wikipedia.org/wiki/Foo_(bar)');
    expect(second).toHaveAttribute('href', 'https://example.com');
  });

  it('links [text](address) and shows the address on hover', () => {
    render(
      <MessageText text="Read [the **guide**](https://example.com/guide) or [mail us](mailto:team@example.com)" />,
    );
    const guide = screen.getByRole('link', { name: 'the guide' });
    expect(guide).toHaveAttribute('href', 'https://example.com/guide');
    expect(guide).toHaveAttribute('title', 'https://example.com/guide');
    expect(guide.querySelector('strong')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'mail us' })).toHaveAttribute(
      'href',
      'mailto:team@example.com',
    );
  });

  it.each([
    '[click](javascript:alert(1))',
    '[click](data:text/html,<script>alert(1)</script>)',
    '[click](vbscript:msgbox)',
    '[click](file:///etc/passwd)',
    '[click](//example.com)',
    '[click](mailto:nobody)',
  ])('refuses the link in %s and shows it as text', (text) => {
    render(<MessageText text={text} />);
    expect(screen.queryByRole('link')).toBeNull();
    expect(document.body).toHaveTextContent(text);
  });

  it('never turns typed HTML into markup', () => {
    const text = '<img src=x onerror=alert(1)> <script>alert(1)</script> **<b>bold</b>**';
    const { container } = render(<MessageText text={text} />);
    expect(container.querySelector('img, script, b')).toBeNull();
    expect(container).toHaveTextContent(
      '<img src=x onerror=alert(1)> <script>alert(1)</script> <b>bold</b>',
    );
  });

  it('stays linear on long hostile input', () => {
    const text = '*_~'.repeat(1300) + '`'.repeat(100);
    const started = performance.now();
    render(<MessageText text={text} />);
    expect(performance.now() - started).toBeLessThan(1000);
  });
});

describe('MessageText blocks', () => {
  it('keeps line breaks and splits paragraphs at empty lines', () => {
    expect(parseMessage('one\ntwo\n\nthree')).toEqual([
      {
        kind: 'paragraph',
        lines: [[{ kind: 'text', text: 'one' }], [{ kind: 'text', text: 'two' }]],
      },
      { kind: 'paragraph', lines: [[{ kind: 'text', text: 'three' }]] },
    ]);
  });

  it('shows lists, a numbered list from its first number, quotes and code', () => {
    const { container } = render(
      <MessageText
        text={
          'Plan:\n- one\n* two\n\n3. three\n4) four\n> said\n> twice\n```\nconst a = 1;\n  *b*\n```'
        }
      />,
    );
    expect(container.querySelector('p')).toHaveTextContent('Plan:');
    expect([...container.querySelectorAll('ul > li')].map((li) => li.textContent)).toEqual([
      'one',
      'two',
    ]);
    const ordered = container.querySelector('ol');
    expect(ordered).toHaveAttribute('start', '3');
    expect([...(ordered?.querySelectorAll('li') ?? [])].map((li) => li.textContent)).toEqual([
      'three',
      'four',
    ]);
    expect(container.querySelector('blockquote')).toHaveTextContent('said twice');
    expect(container.querySelector('pre code')?.textContent).toBe('const a = 1;\n  *b*');
  });

  it('reads ```code``` on one line, and text after the opening fence as code', () => {
    expect(parseMessage('```x = 1```')).toEqual([{ kind: 'code', text: 'x = 1' }]);
    expect(parseMessage('```ls -la\npwd```')).toEqual([{ kind: 'code', text: 'ls -la\npwd' }]);
  });

  it('reads longer fences, tildes and a language as Markdown does', () => {
    const code = { kind: 'code', text: 'Code line 1\nCode line 2' };
    expect(parseMessage('````cs\nCode line 1\nCode line 2\n````')).toEqual([
      { ...code, language: 'cs' },
    ]);
    expect(parseMessage('````\nCode line 1\nCode line 2\n````')).toEqual([code]);
    expect(parseMessage('~~~\nCode line 1\nCode line 2\n~~~')).toEqual([code]);
    // A shorter fence inside is code; only one at least as long closes.
    expect(parseMessage('````\n```\nx\n```\n````')).toEqual([
      { kind: 'code', text: '```\nx\n```' },
    ]);
    expect(parseMessage('```ts\nconst a = 1;\n```')).toEqual([
      { kind: 'code', text: 'const a = 1;', language: 'ts' },
    ]);
  });

  it('reads inline code of several backticks, also over lines of a paragraph', () => {
    expect(parseInline('``a `b` c``')).toEqual([{ kind: 'code', text: 'a `b` c' }]);
    expect(parseInline('`` `x` ``')).toEqual([{ kind: 'code', text: '`x`' }]);
    expect(parseMessage('``\nLine 1\nLine 2\n``')).toEqual([
      { kind: 'paragraph', lines: [[{ kind: 'code', text: 'Line 1 Line 2' }]] },
    ]);
    expect(parseMessage('a `x\ny` b\n*c*')).toEqual([
      {
        kind: 'paragraph',
        lines: [
          [
            { kind: 'text', text: 'a ' },
            { kind: 'code', text: 'x y' },
            { kind: 'text', text: ' b' },
          ],
          [{ kind: 'em', children: [{ kind: 'text', text: 'c' }] }],
        ],
      },
    ]);
    // Bold never runs over a line break.
    expect(parseMessage('**a\nb**')).toEqual([
      {
        kind: 'paragraph',
        lines: [[{ kind: 'text', text: '**a' }], [{ kind: 'text', text: 'b**' }]],
      },
    ]);
    expect(parseInline('`` alone')).toEqual([{ kind: 'text', text: '`` alone' }]);
  });

  it('leaves a fence that is never closed as text', () => {
    expect(parseMessage('```\nnot closed')).toEqual([
      {
        kind: 'paragraph',
        lines: [[{ kind: 'text', text: '```' }], [{ kind: 'text', text: 'not closed' }]],
      },
    ]);
  });

  it('does not read markers of other formats as blocks', () => {
    const { container } = render(
      <MessageText
        text={'# not a heading\n-1 degrees\n| a | b |\n![x](https://example.com/x.png)'}
      />,
    );
    expect(container.querySelector('h1, ul, table, img')).toBeNull();
  });
});

describe('plainMessage', () => {
  it('removes the markers and keeps the words', () => {
    expect(
      plainMessage(
        '**Hi** _there_, see [the guide](https://example.com)\n- one\n2. two\n> quote\n```\ncode\n```',
      ),
    ).toBe('Hi there, see the guide\n• one\n2. two\nquote\ncode');
  });

  it('leaves plain text unchanged', () => {
    expect(plainMessage('Lunch at 12? snake_case 2*3')).toBe('Lunch at 12? snake_case 2*3');
  });
});

describe('MessageText mentions', () => {
  const marked = (text: string, me?: string, channel = false) =>
    [
      ...render(<MessageText text={text} me={me} channel={channel} />).container.querySelectorAll(
        '.mn-format-mention',
      ),
    ].map(
      (node) =>
        `${node.textContent}${node.classList.contains('mn-format-mention-mine') ? '!' : ''}`,
    );

  it('marks mentions, the own ones more, without the end of the sentence', () => {
    expect(marked('Hi @Bob and @carol.', 'bob')).toEqual(['@Bob!', '@carol']);
  });

  it('leaves addresses, paths and code alone', () => {
    expect(marked('bob@example.com /a/@bob `@bob`\n```\n@bob\n```', 'bob')).toEqual([]);
  });

  it('counts @channel and @here as own only in channels', () => {
    expect(marked('@channel @here', 'bob')).toEqual(['@channel', '@here']);
    expect(marked('@channel @here', 'bob', true)).toEqual(['@channel!', '@here!']);
  });

  it('keeps the own name when it ends with a dot', () => {
    expect(marked('Ask @anna.', 'anna.')).toEqual(['@anna.!']);
  });
});
