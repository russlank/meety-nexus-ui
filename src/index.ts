// Public API. Import from '@meety-labs/ui' only; files inside the package are no part of it.
export {
  AttachmentCard,
  AttachmentList,
  attachIcon,
  FileActions,
  ImageAttachment,
  VideoAttachment,
} from './components/Attachments.tsx';
export type {
  AttachmentCardProps,
  AttachmentKind,
  AttachmentState,
  FileActionProps,
  ImageAttachmentProps,
  VideoAttachmentProps,
} from './components/Attachments.tsx';
export { FileViewer } from './components/FileViewer.tsx';
export type { FileViewerProps, ViewedFile } from './components/FileViewer.tsx';
export { AppShell, NavItem, NavRail, TopBar } from './components/AppShell.tsx';
export type { AppShellProps, NavItemProps } from './components/AppShell.tsx';
export { Avatar } from './components/Avatar.tsx';
export type { AvatarProps } from './components/Avatar.tsx';
export { Button, ButtonLink } from './components/Button.tsx';
export type { ButtonLinkProps, ButtonProps, ButtonVariant } from './components/Button.tsx';
export { ChatLayout, ChatPane } from './components/ChatLayout.tsx';
export type { ChatLayoutProps, ChatPaneProps } from './components/ChatLayout.tsx';
export { AttachButtons } from './components/AttachButtons.tsx';
export type { AttachButtonsProps } from './components/AttachButtons.tsx';
export { Composer } from './components/Composer.tsx';
export type { ComposerProps } from './components/Composer.tsx';
export { AvatarStack, ConversationItem } from './components/ConversationItem.tsx';
export type { AvatarStackProps, ConversationItemProps } from './components/ConversationItem.tsx';
export {
  DayDivider,
  MessageAction,
  MessageRow,
  ThreadSummary,
  TypingIndicator,
} from './components/MessageRow.tsx';
export type {
  MessageActionProps,
  MessageRowProps,
  ThreadSummaryProps,
} from './components/MessageRow.tsx';
export {
  applyEdit,
  continueList,
  editingKeyDown,
  editingPaste,
  linkSelection,
  shortcutFormat,
  toggleFormat,
} from './components/textEditing.ts';
export type { FormatKind, TextEdit } from './components/textEditing.ts';
export { MessageText } from './components/MessageText.tsx';
export type { MessageTextProps } from './components/MessageText.tsx';
export { parseMessage, plainMessage } from './components/messageMarkup.ts';
export { splitMentions } from './components/messageMentions.ts';
export type { MentionPart } from './components/messageMentions.ts';
export type { Block as MessageBlock, Inline as MessageInline } from './components/messageMarkup.ts';
export { ConfirmDialog } from './components/ConfirmDialog.tsx';
export type { ConfirmDialogProps } from './components/ConfirmDialog.tsx';
export { Banner, EmptyState, ErrorMessage, Hint } from './components/Feedback.tsx';
export { Select, TextField } from './components/Field.tsx';
export type { SelectProps, TextFieldProps } from './components/Field.tsx';
export { IconButton } from './components/IconButton.tsx';
export type { IconButtonProps } from './components/IconButton.tsx';
export { FilterChip, Status, Tag } from './components/Indicators.tsx';
export type { FilterChipProps } from './components/Indicators.tsx';
export { InlineConfirm } from './components/InlineConfirm.tsx';
export type { InlineConfirmProps } from './components/InlineConfirm.tsx';
export { ItemRow } from './components/ItemRow.tsx';
export type { ItemRowProps } from './components/ItemRow.tsx';
export { initials, toneOf } from './components/initials.ts';
export { ListHeader, PersonList, PersonRow } from './components/PersonList.tsx';
export type { PersonRowProps } from './components/PersonList.tsx';
export { Page, SectionHeading } from './components/Page.tsx';
export { SearchField } from './components/SearchField.tsx';
export type { SearchFieldProps } from './components/SearchField.tsx';
export { Switch } from './components/Switch.tsx';
export type { SwitchProps } from './components/Switch.tsx';
export { SplitView } from './components/SplitView.tsx';
export type { SplitViewProps } from './components/SplitView.tsx';
export { ThemeScope, themes, useShownTheme } from './theme/theme.tsx';
export type { Theme } from './theme/theme.tsx';
export { ZoomScope } from './theme/zoom.tsx';
export { version } from './version.ts';
export {
  AddReactionIcon,
  defaultEmoji,
  EmojiPicker,
  ReactionBar,
} from './components/Reactions.tsx';
export type {
  EmojiGroup,
  EmojiPickerProps,
  ReactionBarProps,
  ReactionChip,
} from './components/Reactions.tsx';
