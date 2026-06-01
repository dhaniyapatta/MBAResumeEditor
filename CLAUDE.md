# ResumeEditor — Claude Code Project Notes

## What this is
A Vite + React resume builder that outputs IIM-style MBA CVs (matching `MBA CV Template Generic.docx`).  
**Stack:** React 19, Vite 6, html2pdf.js, custom CSS only, no backend, localStorage autosave.

## Architecture (read before touching anything)

### Two Preview instances in App.jsx
- **Hidden one** (`pdfRef`) — full 8.25in wide, off-screen at `left: -9999px`. Used ONLY for PDF export.
- **Visible one** — displayed with CSS `zoom` (computed by ResizeObserver) to fit the 25% pane in edit mode.
- **Why two?** CSS zoom corrupts html2pdf output. Never remove the hidden copy.

### Per-section `<table>` architecture (Preview.jsx)
Each section is its own `<table class="resume-section-table">`. They overlap borders via `margin-top: -0.75pt` to look like one continuous table. `table-layout: auto` so each section controls its own column widths independently.

### Rich text everywhere (as of latest session)
- **Editor fields** (`Form.jsx`): `RichField` component — `contentEditable` div with `Cmd/Ctrl+B` (bold) and `Cmd/Ctrl+I` (italic) via `document.execCommand`.
- **Preview** (`Preview.jsx`): every text cell uses `dangerouslySetInnerHTML`. Never revert to `{e.field}` text rendering.
- **Bullets** stored as `string[]` where each element is an HTML string. Joined with `<br>` for the editor, split on `<br>` when extracted.
- **`LabelInput`** (Rename fields panel) stays as a plain `<input>` — it's sidebar UI, not resume content.

### Work Experience side labels (Full Time / Intern)
- Each work entry has an optional `group` HTML string. Consecutive entries sharing the same `group` (compared via `stripHtml`) merge into one rotated left cell (`.work-group-label`, `writing-mode: vertical-rl` + `rotate(180deg)`) spanning their rows via `rowSpan`.
- Grouping is active for the section if *any* non-row entry has a non-empty `group`. When active, the header row gains a 4th (leftmost) column; spike/bullet rows stay at 3 cols since the group cell's `rowSpan` covers them. Entries with an empty group get an invisible spacer cell.
- DOCX export mirrors this with a vertical-merged `TextDirection.BOTTOM_TO_TOP_LEFT_TO_RIGHT` cell.
- **Internship Projects section was removed** — internships now live in Work Experience under an `Intern` side label.

### Spike rows
- Stored as `entry.spikes: Array<{id, entryType:'row', cells:string[]}>` — same shape as row entries.
- **Work Experience**: spikes render as full `<tr>` rows *between* the job header and bullets.
- **Academic Achievements / Extracurricular**: spikes render *inside* the description `<td>` via `SpikeInCell` (flex row).
- **All others**: spikes render as full `<tr>` rows *before* the entry's data row.

### Layout modes (App.jsx)
- **Edit mode**: sidebar 75%, preview 25% (mini zoom). Class: `app-layout--edit`
- **Preview mode**: sidebar 360px fixed, preview fills rest. Class: `app-layout--preview`
- Toggle via the "Preview" / "← Edit" button in the sidebar header.

## Key files
| File | Purpose |
|------|---------|
| `src/App.jsx` | State owner, PDF export, JSON import/export, localStorage autosave, layout mode |
| `src/components/ResumeTemplate/Preview.jsx` | Pure render, all `dangerouslySetInnerHTML` |
| `src/components/ResumeTemplate/Form.jsx` | Sidebar editor, `RichField` component |
| `src/components/ResumeTemplate/config.js` | `emptyData()`, `sampleData`, `emptyEntry()`, `emptyRowEntry()`, `defaultLabels()` |
| `src/components/ResumeTemplate/template.css` | Resume visual styles (pt units only, scoped to `.resume-page`) |
| `src/index.css` | Dark editor workspace UI |
| `src/components/shared/utils.js` | `generateId()`, `moveItem()`, `stripHtml()` |

## Rules / conventions
- **`template.css`**: `pt` units only (no `rem`/`em`). All styles scoped to `.resume-page`.
- **`index.css`**: editor UI only (dark theme). Never bleed resume styles here.
- Section column widths are set **inline** on `<td>` elements, not in CSS — each section needs different widths.
- `stripHtml()` is used for **empty-checks only** — never render stripped output; always render the original HTML.
- `LabelInput` uses a plain controlled `<input>` — it must NOT be converted to `RichField`.

## Run
```bash
npm run dev   # localhost:5173
npm run build
```
