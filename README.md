# Meety Nexus UI

[![GitHub Release](https://img.shields.io/github/v/release/russlank/meety-nexus-ui?sort=semver&style=flat-square&logo=github&label=GitHub%20release&color=0d9488)](https://github.com/russlank/meety-nexus-ui/releases/latest)
[![CI](https://img.shields.io/github/actions/workflow/status/russlank/meety-nexus-ui/ci.yml?branch=main&style=flat-square&logo=githubactions&logoColor=white&label=CI)](https://github.com/russlank/meety-nexus-ui/actions/workflows/ci.yml)
[![React](https://img.shields.io/badge/React-19-0d9488?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![CSP](https://img.shields.io/badge/CSP-strict%2C%20no%20inline%20styles-0d9488?style=flat-square)](#living-beside-the-applications-styles)
[![License](https://img.shields.io/github/license/russlank/meety-nexus-ui?style=flat-square&color=0d9488)](LICENSE)
[![GitHub Sponsors](https://img.shields.io/badge/Sponsor-%E2%9D%A4-db61a2?style=flat-square&logo=githubsponsors&logoColor=white)](https://github.com/sponsors/russlank)
[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-%23FFDD00.svg?style=flat-square&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/russlank)

React components, layouts and design tokens for Meety applications, packaged as `@meety-labs/ui`.
The compiled style sheet works without Tailwind in the application, styles nothing outside its own
components, and needs no inline styles, so it runs under a strict Content Security Policy.

The web client of [Meety Nexus](https://github.com/russlank/meety-nexus) and
[Meety Nexus Desktop](https://github.com/russlank/meety-nexus-desktop) are built with it.

- **Light, dark and system themes**, every value a CSS variable you can adjust.
- **Accessible by default**: labelled fields, native dialogs, focus that moves and returns, checked
  against WCAG 2.2 AA in a real browser.
- **Phone to desktop**: the shell moves its navigation to the bottom and lists show one side on
  small screens.

## Use

The package is distributed as an npm tarball attached to a GitHub release (no registry):

```sh
npm install --save-exact https://github.com/russlank/meety-nexus-ui/releases/download/v0.9.1/meety-labs-ui-0.9.1.tgz
```

```tsx
import { Button, ThemeScope } from '@meety-labs/ui';
import '@meety-labs/ui/styles.css';

export function Example() {
  return (
    <ThemeScope theme="system">
      <Button variant="primary" onClick={() => alert('Called')}>
        Call
      </Button>
    </ThemeScope>
  );
}
```

Needs React 19. Supported browsers: current Chrome, Edge, Firefox and Safari.

### Fonts and icons

The tokens name the font _Manrope Variable_ and fall back to the system font. Load it yourself, for
example with `@fontsource-variable/manrope`, if you want it. The package contains no icons: give
components any React element as `icon`, for example from `lucide-react`.

### Themes

`<ThemeScope theme="light" | "dark" | "system">` themes its children. To theme the whole page,
including scroll bars, set `data-mn-theme` on the `html` element instead (put `data-mn-theme="system"`
in the HTML, so that the right colours show before the script runs). Keeping the user's choice is up
to the application; `useShownTheme(theme)` tells whether `light` or `dark` is shown.

### Sizes

For people who need it larger (or smaller):

- **Text**: set `--mn-font-scale` on the `html` element, for example `1.15`; every text size of the
  components is multiplied by it.
- **Messages**: `--mn-message-scale` on an ancestor, for example `1.3`, enlarges the text of messages and of the
  composer on top of that, and nothing else.
- **Everything**: `<ZoomScope zoom={1.3}>` around the application enlarges text, buttons, icons and
  spaces. While it zooms, it fills the window and scrolls by itself, and an `AppShell` inside fills it.
  Keep it mounted when the zoom changes.
- **Message buttons**: on touch screens they appear when a message is tapped. With
  `data-mn-message-actions="always"` on an ancestor, they stay below every message.

### Tokens

Every value is a CSS variable with the prefix `--mn-`. Colours follow the theme; set them on a theme
scope to adjust them:

| Group              | Variables                                                                                                                   |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Surfaces           | `--mn-canvas`, `--mn-chrome`, `--mn-surface`, `--mn-raised`, `--mn-hover`, `--mn-selected`, `--mn-backdrop`                 |
| Text and lines     | `--mn-text`, `--mn-muted`, `--mn-border`                                                                                    |
| Actions and states | `--mn-accent`, `--mn-on-accent`, `--mn-danger`, `--mn-danger-soft`, `--mn-positive`, `--mn-favourite`                       |
| Avatars            | `--mn-tone-0` … `--mn-tone-4`, `--mn-on-tone-0` … `--mn-on-tone-4`                                                          |
| Type               | `--mn-font-sans`, `--mn-font-mono`, `--mn-text-2xs` … `--mn-text-2xl`, `--mn-font-weight-medium` … `--mn-font-weight-black` |
| Shape              | `--mn-radius-xs` … `--mn-radius-3xl`, `--mn-shadow-overlay`, `--mn-ease-standard`                                           |

### Living beside the application's styles

- Classes have the prefix `mn:` (utilities) or `mn-` (layouts). No rule targets a plain element.
- The package's rules are in no cascade layer. Put the application's own resets of plain elements
  (`button { … }`) into a layer, or keep them out of the components' way: unlayered element rules of
  the application can change properties that a component leaves to its reset.
- An application may use its own Tailwind next to it, with or without its reset.

### Components

| Component                                                                               | Purpose                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AppShell`, `TopBar`, `NavRail`, `NavItem`                                              | Bar at the top, navigation at the side (at the bottom on phones), content that alone scrolls                                                                                                                                                                                                                                                                                                               |
| `SplitView`                                                                             | A list beside its details; on phones one of them                                                                                                                                                                                                                                                                                                                                                           |
| `Button`, `ButtonLink`, `IconButton`                                                    | Text and icon buttons; `type="button"` unless set; a link that looks like a button                                                                                                                                                                                                                                                                                                                         |
| `SearchField`                                                                           | A labelled search box with an optional key hint                                                                                                                                                                                                                                                                                                                                                            |
| `Avatar`                                                                                | A picture or initials in a tile, with a dot for "connected"; also `initials()`, `toneOf()`                                                                                                                                                                                                                                                                                                                 |
| `PersonList`, `PersonRow`, `ListHeader`                                                 | A list of people with a select button and actions                                                                                                                                                                                                                                                                                                                                                          |
| `ErrorMessage`, `EmptyState`, `Hint`                                                    | Problems, empty lists, small notes                                                                                                                                                                                                                                                                                                                                                                         |
| `ConfirmDialog`                                                                         | Asks before an action; a native modal dialog                                                                                                                                                                                                                                                                                                                                                               |
| `InlineConfirm`                                                                         | Asks in place, below what it is about; the focus moves in and back                                                                                                                                                                                                                                                                                                                                         |
| `Page`, `SectionHeading`                                                                | A page with its heading, and headings of its parts                                                                                                                                                                                                                                                                                                                                                         |
| `ItemRow`                                                                               | A line of a list or of settings: start, title and meta, controls, content below                                                                                                                                                                                                                                                                                                                            |
| `TextField`, `Select`, `Switch`                                                         | Labelled text field, native select, checkbox as a switch                                                                                                                                                                                                                                                                                                                                                   |
| `FilterChip`, `Tag`, `Status`, `Banner`                                                 | Pressed filters with a count, short labels, a state with a dot, notices                                                                                                                                                                                                                                                                                                                                    |
| `ChatLayout`, `ChatPane`                                                                | Conversations, the open one and a thread side by side (one pane on phones); a pane that keeps its end in view                                                                                                                                                                                                                                                                                              |
| `MessageRow`, `MessageAction`, `ThreadSummary`, `DayDivider`, `TypingIndicator`         | A message with its actions on hover (on tap on touch screens), a thread under it, days, who is typing                                                                                                                                                                                                                                                                                                      |
| `MessageText`, `plainMessage`, `parseMessage`                                           | The text of a message with a subset of Markdown (bold, italic, strike-through, code, code blocks, quotes, lists, links), built as elements and never as HTML; `plainMessage` gives the words without markers for one-line previews                                                                                                                                                                         |
| `Composer`                                                                              | Writes a message: Enter sends, Shift+Enter starts a new line (the next item in a list), grows with the text; Ctrl/⌘ with B, I, E or Shift+X formats the selection, a pasted web address over selected text links it; `resetKey`, `initialText` and `onTextChange` keep a draft per conversation; with `onAttach` files come by a button, by dropping or by pasting, and `files` shows them above the field |
| `editingKeyDown`, `editingPaste`, `toggleFormat`, `linkSelection`, `continueList`       | The same editing help for an application's own text fields, such as an edit form; the rules are pure functions on the text and the selection                                                                                                                                                                                                                                                               |
| `ConversationItem`, `AvatarStack`                                                       | A conversation in the list with its people, newest message and unread count                                                                                                                                                                                                                                                                                                                                |
| `ReactionBar`, `EmojiPicker`, `AddReactionIcon`                                         | Emoji on a message with their counts, and a small picker                                                                                                                                                                                                                                                                                                                                                   |
| `AttachmentCard`, `ImageAttachment`, `VideoAttachment`, `AttachmentList`, `FileActions` | A file with its kind, name and size (ready, uploading, failed or lost: a lost file stays in place, greyed); picture and video previews that fall back to a card; buttons to open a file in a tab and download it                                                                                                                                                                                           |
| `AttachButtons`                                                                         | On a touch screen one button for photos and videos and one for any file; with a mouse one button                                                                                                                                                                                                                                                                                                           |
| `FileViewer`                                                                            | Shows pictures and plays video and sound above the page, one at a time, with buttons and arrows to the others, to open in a tab and to download                                                                                                                                                                                                                                                            |

Callbacks run inside the user's click, so an application may open a window or play a sound in them.

## Develop

On Linux, or in WSL 2 on Windows; nothing else is checked.

```sh
npm ci
npm run dev                      # the playground, http://127.0.0.1:5190
npm run lint && npm run typecheck && npm test
npm run build                    # dist/: JavaScript, declarations, styles.css
scripts/browser-check.sh         # the playground in Chromium under a strict CSP
scripts/consumer-check.sh        # the packed tarball in an unrelated application
```

The browser checks run in the Playwright container image of the pinned version (Docker needed).
`ci/gates.sh` runs all of it, as the pipelines do (`ci/gates.sh unit` needs Node only).

### Playground

A page with every component and synthetic data, for trying them out while you work on them.

```sh
npm ci            # once
npm run dev       # http://127.0.0.1:5190
```

- It imports the components from `src/`, not from `dist/`: a change shows at once, without a build.
- The **Theme** list at the top switches between the themes; **system** follows the operating system.
- Port 5190 is fixed; if another program holds it, Vite stops instead of taking another port. Under
  WSL 2, a browser in Windows opens the same address.
- `playground/host.css` gives the page rules of its own, as an application has them, to show that
  the components keep their look beside them (see [Living beside the application's styles](#living-beside-the-applications-styles)).

| File                        | What it holds                                         |
| --------------------------- | ----------------------------------------------------- |
| `playground/main.tsx`       | The page: every component with example data and state |
| `playground/host.css`       | The host's own rules                                  |
| `playground/playground.css` | The library's styles and the page's own classes       |
| `playground/vite.config.ts` | Address, port and build of the page                   |

A new component belongs on the page. `scripts/browser-check.sh` builds the page and checks it in
Chromium under a strict CSP, finding elements by their `data-testid`; keep those when you change it.

## Pipelines and releases

- Woodpecker (`.woodpecker/ci.yaml`) and GitHub Actions (`.github/workflows/ci.yml`) run the gates
  on every push and pull request.
- A tag `vX.Y.Z` on GitHub runs `.github/workflows/release.yml`: the gates again, then a GitHub
  release with `meety-labs-ui-X.Y.Z.tgz` and its SHA-256; the notes are the section of
  `CHANGELOG.md`. A version with a suffix (`0.1.0-rc.1`) becomes a pre-release. Nothing goes to the
  npm registry.

To release: set `version` in `package.json`, `package-lock.json` and `src/version.ts`, rename
`## [Unreleased]` in `CHANGELOG.md` to `## [X.Y.Z] - YYYY-MM-DD`, commit, then tag `vX.Y.Z` and
push the tag (`ci/check-version.sh vX.Y.Z` checks both before).

## Related projects

- [Meety Nexus](https://github.com/russlank/meety-nexus): calls on your own server; its web client
  uses this package.
- [Meety Nexus Desktop](https://github.com/russlank/meety-nexus-desktop): the desktop client.
- [Meety](https://github.com/russlank/meety): the self-hosted video meetings.

## Licence

MIT, see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md).
