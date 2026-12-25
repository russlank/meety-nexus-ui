import {
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cx } from '../classes.ts';
import { AttachButtons } from './AttachButtons.tsx';
import { IconButton } from './IconButton.tsx';
import { editingKeyDown, editingPaste } from './textEditing.ts';

export interface ComposerProps {
  /** The accessible name of the field. */
  label: string;
  placeholder?: string;
  /**
   * Called with the text; the field is emptied. Text of spaces only is not sent, unless something
   * is `attached`: then the text may be empty.
   */
  onSend: (text: string) => void;
  /** While the user types, on every change that leaves text. */
  onTyping?: () => void;
  maxLength?: number;
  sendLabel?: string;
  sendIcon?: ReactNode;
  disabled?: boolean;
  /**
   * Changing it starts the field again with `initialText`, for example for another conversation.
   * Pass it whenever one composer serves several conversations, or text goes to the wrong one.
   */
  resetKey?: string;
  /** The text at the start and after `resetKey` changes, such as a draft kept for the conversation. */
  initialText?: string;
  /** Every change of the text, also emptying after sending: for keeping a draft. */
  onTextChange?: (text: string) => void;
  /**
   * Files chosen with the button, dropped on the composer or pasted into it. Without it there is no
   * button, and dropped or pasted files are left to the browser.
   */
  onAttach?: (files: File[]) => void;
  attachLabel?: string;
  /** On a touch screen: the button for the photo library, and the one for any file. */
  mediaLabel?: string;
  filesLabel?: string;
  /** The files to be sent, such as AttachmentCards in an AttachmentList; shown above the field. */
  files?: ReactNode;
  /** Something besides text will be sent, such as files: sending works without text. */
  attached?: boolean;
  /** Sending waits, for example until the files are uploaded. */
  waiting?: boolean;
}

/** The height up to which the field grows with its text, in pixels. */
const tallest = 200;

const sendArrow = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M22 2 11 13" />
    <path d="m22 2-7 20-4-9-9-4z" />
  </svg>
);

const filesOf = (list: FileList | null | undefined) => [...(list ?? [])];

/**
 * A field to write a message: Enter sends, Shift+Enter starts a new line (the next item in a list),
 * and it grows with the text. Ctrl or ⌘ with B, I, E or Shift+X formats the selection, and a web
 * address pasted over selected text links it (see `editingKeyDown`). With `onAttach`, files come in
 * through a button, by dropping or by pasting.
 */
export function Composer({
  label,
  placeholder,
  onSend,
  onTyping,
  maxLength,
  sendLabel = 'Send',
  sendIcon = sendArrow,
  disabled = false,
  resetKey,
  initialText = '',
  onTextChange,
  onAttach,
  attachLabel = 'Attach files',
  mediaLabel,
  filesLabel,
  files,
  attached = false,
  waiting = false,
}: ComposerProps) {
  const [text, setTextState] = useState(initialText);
  const [key, setKey] = useState(resetKey);
  const [dropping, setDropping] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  if (key !== resetKey) {
    setKey(resetKey);
    setTextState(initialText);
  }
  const setText = (next: string) => {
    setTextState(next);
    onTextChange?.(next);
  };

  // Before the browser paints, so that the field does not jump.
  useLayoutEffect(() => {
    const element = field.current;
    if (element) {
      element.style.height = 'auto';
      element.style.height = `${Math.min(element.scrollHeight, tallest)}px`;
    }
  }, [text]);

  const sendable = !disabled && !waiting && (attached || text.trim() !== '');
  const send = (event?: FormEvent) => {
    event?.preventDefault();
    if (sendable) {
      onSend(attached ? text.trim() : text);
      setText('');
    }
  };
  const change = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setText(event.target.value);
    if (event.target.value.trim()) onTyping?.();
  };
  const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (editingKeyDown(event, setText)) return;
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      send(event);
    }
  };

  const attach = (chosen: File[]) => {
    if (onAttach && !disabled && chosen.length > 0) onAttach(chosen);
  };
  const carriesFiles = (event: DragEvent) => event.dataTransfer.types.includes('Files');
  const drag = onAttach && {
    onDragOver: (event: DragEvent<HTMLFormElement>) => {
      if (!carriesFiles(event)) return;
      event.preventDefault();
      setDropping(true);
    },
    onDragLeave: (event: DragEvent<HTMLFormElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropping(false);
    },
    onDrop: (event: DragEvent<HTMLFormElement>) => {
      if (!carriesFiles(event)) return;
      event.preventDefault();
      setDropping(false);
      attach(filesOf(event.dataTransfer.files));
    },
  };
  const paste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = filesOf(event.clipboardData.files);
    if (pasted.length > 0) {
      // Files, not their names as text; without onAttach they stay the browser's.
      if (onAttach) {
        event.preventDefault();
        attach(pasted);
      }
      return;
    }
    editingPaste(event, setText);
  };

  return (
    <form
      className={cx('mn-composer', dropping && 'mn-composer-dropping')}
      onSubmit={send}
      {...drag}
    >
      {files && <div className="mn-composer-files">{files}</div>}
      {onAttach && (
        <AttachButtons
          onAttach={attach}
          disabled={disabled}
          attachLabel={attachLabel}
          {...(mediaLabel ? { mediaLabel } : {})}
          {...(filesLabel ? { filesLabel } : {})}
        />
      )}
      <textarea
        ref={field}
        aria-label={label}
        placeholder={placeholder}
        rows={1}
        dir="auto"
        value={text}
        maxLength={maxLength}
        disabled={disabled}
        onChange={change}
        onKeyDown={keyDown}
        onPaste={paste}
      />
      <IconButton
        type="submit"
        label={sendLabel}
        icon={sendIcon}
        size="compact"
        disabled={!sendable}
      />
    </form>
  );
}
