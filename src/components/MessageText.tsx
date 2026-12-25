import type { ReactNode } from 'react';
import { parseMessage, type Block, type Inline } from './messageMarkup.ts';
import { splitMentions } from './messageMentions.ts';

export interface MessageTextProps {
  /** What the person typed, unchanged. */
  text: string;
  /** The own login name: mentions of it stand out from other mentions. */
  me?: string;
  /** In a channel `@channel` and `@here` mention the own user too. */
  channel?: boolean;
}

interface Mentions {
  me?: string;
  channel: boolean;
}

/**
 * The text of a message with its Markdown formatting: bold, italic, strike-through, code, code
 * blocks, quotes, lists and links (see `parseMessage`). Built as elements, never as HTML, so nothing typed
 * can become markup. Links open in a tab of their own, which learns nothing about this page, and
 * show their address on hover. Mentions (`@name`) outside code are marked, those of the own user more.
 */
export function MessageText({ text, me, channel = false }: MessageTextProps) {
  const mentions: Mentions = { me, channel };
  return <>{parseMessage(text).map((part, key) => block(part, key, mentions))}</>;
}

function block(part: Block, key: number, mentions: Mentions): ReactNode {
  switch (part.kind) {
    case 'paragraph':
      return (
        <p key={key} className="mn-format-block">
          {lines(part.lines, mentions)}
        </p>
      );
    case 'quote':
      return (
        <blockquote key={key} className="mn-format-block mn-format-quote">
          {lines(part.lines, mentions)}
        </blockquote>
      );
    case 'code':
      return (
        <pre key={key} className="mn-format-block mn-format-codeblock">
          <code>{part.text}</code>
        </pre>
      );
    case 'list': {
      const items = part.items.map((item, n) => <li key={n}>{inline(item, mentions)}</li>);
      return part.ordered ? (
        <ol
          key={key}
          className="mn-format-block mn-format-list mn-format-list-ordered"
          start={part.start === 1 ? undefined : part.start}
        >
          {items}
        </ol>
      ) : (
        <ul key={key} className="mn-format-block mn-format-list">
          {items}
        </ul>
      );
    }
  }
}

/** Lines of one block, with the line breaks the person typed. */
const lines = (parts: Inline[][], mentions: Mentions) =>
  parts.map((line, n) => (
    <span key={n}>
      {n > 0 ? '\n' : null}
      {inline(line, mentions)}
    </span>
  ));

const inline = (parts: Inline[], mentions: Mentions) =>
  parts.map((part, key) => element(part, key, mentions));

/** Text with its mentions marked; links keep theirs as text. */
function marked(text: string, key: number, { me, channel }: Mentions): ReactNode {
  const parts = splitMentions(text, me, channel);
  if (parts.every((part) => 'text' in part)) return text;
  return (
    <span key={key}>
      {parts.map((part, n) =>
        'text' in part ? (
          part.text
        ) : (
          <span
            key={n}
            className={part.mine ? 'mn-format-mention mn-format-mention-mine' : 'mn-format-mention'}
          >
            @{part.name}
          </span>
        ),
      )}
    </span>
  );
}

function element(part: Inline, key: number, mentions: Mentions): ReactNode {
  switch (part.kind) {
    case 'text':
      return marked(part.text, key, mentions);
    case 'code':
      return (
        <code key={key} className="mn-format-code">
          {part.text}
        </code>
      );
    case 'strong':
      return (
        <strong key={key} className="mn-format-strong">
          {inline(part.children, mentions)}
        </strong>
      );
    case 'em':
      return <em key={key}>{inline(part.children, mentions)}</em>;
    case 'strike':
      return <s key={key}>{inline(part.children, mentions)}</s>;
    case 'link':
      return (
        <a key={key} href={part.href} title={part.href} target="_blank" rel="noopener noreferrer">
          {inline(part.children, mentions)}
        </a>
      );
  }
}
