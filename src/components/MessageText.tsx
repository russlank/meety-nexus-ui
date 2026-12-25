import type { ReactNode } from 'react';
import { parseMessage, type Block, type Inline } from './messageMarkup.ts';

export interface MessageTextProps {
  /** What the person typed, unchanged. */
  text: string;
}

/**
 * The text of a message with its Markdown formatting: bold, italic, strike-through, code, code
 * blocks, quotes, lists and links (see `parseMessage`). Built as elements, never as HTML, so nothing typed
 * can become markup. Links open in a tab of their own, which learns nothing about this page, and
 * show their address on hover.
 */
export function MessageText({ text }: MessageTextProps) {
  return <>{parseMessage(text).map(block)}</>;
}

function block(part: Block, key: number): ReactNode {
  switch (part.kind) {
    case 'paragraph':
      return (
        <p key={key} className="mn-format-block">
          {lines(part.lines)}
        </p>
      );
    case 'quote':
      return (
        <blockquote key={key} className="mn-format-block mn-format-quote">
          {lines(part.lines)}
        </blockquote>
      );
    case 'code':
      return (
        <pre key={key} className="mn-format-block mn-format-codeblock">
          <code>{part.text}</code>
        </pre>
      );
    case 'list': {
      const items = part.items.map((item, n) => <li key={n}>{inline(item)}</li>);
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
const lines = (parts: Inline[][]) =>
  parts.map((line, n) => (
    <span key={n}>
      {n > 0 ? '\n' : null}
      {inline(line)}
    </span>
  ));

const inline = (parts: Inline[]) => parts.map(element);

function element(part: Inline, key: number): ReactNode {
  switch (part.kind) {
    case 'text':
      return part.text;
    case 'code':
      return (
        <code key={key} className="mn-format-code">
          {part.text}
        </code>
      );
    case 'strong':
      return (
        <strong key={key} className="mn-format-strong">
          {inline(part.children)}
        </strong>
      );
    case 'em':
      return <em key={key}>{inline(part.children)}</em>;
    case 'strike':
      return <s key={key}>{inline(part.children)}</s>;
    case 'link':
      return (
        <a key={key} href={part.href} title={part.href} target="_blank" rel="noopener noreferrer">
          {inline(part.children)}
        </a>
      );
  }
}
