# ebda3.me design system (owned by the `uiux-design-system` specialist)

**Status: a starting skeleton (4 Dec 2026).** The design-system specialist's first task is to complete this from the
code: every token and component with its file and a real use, and the known gaps. Until then, read the CSS itself.

## Tokens (shop: `public/css/styles.css` `:root`)
| Token | Value | Use |
|---|---|---|
| `--ink` | #171a21 | main text |
| `--ink-2` | #4a5160 | secondary text |
| `--ink-3` | #7b8394 | hints, muted |
| `--line` | #e3e6ec | borders, dividers |
| `--bg` | #f6f7f9 | page background |
| `--card` | #ffffff | cards |
| `--accent` / `--accent-ink` / `--accent-soft` | #ca3d1a / #fff / #fff0eb | main action, its text, its tint |
| `--ok` / `--warn` / `--bad` | #138a4a / #b26b00 / #c62828 | success / warning / error |
| `--radius` | 12px | cards, buttons |
| `--shadow` | two-layer soft shadow | raised cards |

Dark mode values, spacing scale, type scale and fonts (`public/fonts/fonts.css`: Cairo, Tajawal, Amiri…): to be listed.

## Breakpoints
Phone ≤ 820 px (`MOBILE`), desk ≥ 1200 px (`DESK`); dashboard side menu from 1000 px.

## Components (to be completed: file · class · states · when to use)
- Buttons: `.btn`, `.btn-sm`, `.btn-block`, the accent button (styles.css).
- Dashboard shell: side menu, top bar, phone bottom bar `#na-bottom`, «المزيد» sheet (admin-shell.css).
- Cards `.na-card`, chips `.na-chip` (with `.on`), side panel `.na-panel` (admin-orders.css), dialogs `dialog.ask-form`,
  toasts, «اليوم» cards `.na-need` (admin-today.js), forms `.na-form`, money inputs `.fin-in` (admin-finance.css).
- Warehouse and books components: `admin-warehouse*.css`, `admin-books.css`.

## Known gaps (to be confirmed and listed)
- Many dashboard CSS files use raw colours instead of tokens.
- No shared spacing or type scale yet.
