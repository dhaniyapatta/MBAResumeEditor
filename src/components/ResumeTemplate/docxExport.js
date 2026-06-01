/**
 * docxExport.js
 * Generates a .docx blob from resume data, mirroring the Preview.jsx layout.
 * Uses the `docx` package (v9+). No DOM manipulation — runs in the browser.
 */
import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextDirection,
  TextRun,
  VerticalAlign,
  VerticalMergeType,
  WidthType,
} from 'docx';

// ── Unit helpers ──────────────────────────────────────────────────────────────
const IN  = v => Math.round(v * 1440);   // inches → twips (DXA)
const PT  = v => v * 2;                  // pt → half-points (docx size unit)

const PAGE_W    = IN(8.25);
const PAD_H     = IN(0.59);
const PAD_V     = IN(0.40);
const CONTENT_W = PAGE_W - 2 * PAD_H;   // ≈ 10181 twips

const FONT = 'Garamond';

// ── HTML → plain text (for empty-checks only) ─────────────────────────────────
function strip(html) {
  return html ? html.replace(/<[^>]+>/g, '') : '';
}

// ── HTML → TextRun[] (handles <b>/<strong> and <i>/<em>) ─────────────────────
function runs(html, base = {}) {
  const defaults = { font: FONT, size: PT(10) };
  if (!html || !strip(html).trim()) {
    return [new TextRun({ text: '', ...defaults, ...base })];
  }

  const normalized = html.replace(/<br\s*\/?>/gi, '\n');
  const result = [];

  try {
    const dom = new DOMParser().parseFromString(`<body>${normalized}</body>`, 'text/html');

    function walk(node, opts) {
      if (node.nodeType === 3 /* TEXT_NODE */) {
        const text = node.textContent;
        if (text) result.push(new TextRun({ ...defaults, ...opts, text }));
      } else if (node.nodeType === 1 /* ELEMENT_NODE */) {
        const tag = node.tagName.toLowerCase();
        walk_children(node, {
          ...opts,
          bold:    opts.bold    || tag === 'b' || tag === 'strong',
          italics: opts.italics || tag === 'i' || tag === 'em',
        });
      }
    }

    function walk_children(node, opts) {
      node.childNodes.forEach(c => walk(c, opts));
    }

    walk(dom.body, base);
  } catch {
    // Fallback: strip tags
    result.push(new TextRun({ ...defaults, ...base, text: strip(html) }));
  }

  return result.length ? result : [new TextRun({ text: '', ...defaults, ...base })];
}

// ── Paragraph helpers ─────────────────────────────────────────────────────────

/** Plain paragraph with optional run/para overrides */
function p(html, runOpts = {}, paraOpts = {}) {
  return new Paragraph({
    children: runs(html, runOpts),
    spacing: { before: 30, after: 30 },
    ...paraOpts,
  });
}

/** Same gray as spike rows / side label — used to highlight role headers and
 *  left label cells in 2-column sections. */
const HEADER_SHADING_OPT = { shading: { type: ShadingType.SOLID, color: 'A4A4A4', fill: 'A4A4A4' } };

/** Bullet paragraph (• prefix + hanging indent) */
function bulletP(html) {
  return new Paragraph({
    children: [
      new TextRun({ text: '•  ', font: FONT, size: PT(10) }),
      ...runs(html),
    ],
    indent: { left: 220, hanging: 220 },
    spacing: { before: 20, after: 20 },
  });
}

// ── Border helpers ────────────────────────────────────────────────────────────

const GRAY = 'A6A6A6';

function bd(color = GRAY) {
  return { style: BorderStyle.SINGLE, size: 4, color };
}
function noBd() {
  return { style: BorderStyle.NIL, size: 0, color: 'FFFFFF' };
}

// All four sides bordered — used on every data cell
const CELL_BD = { top: bd(), bottom: bd(), left: bd(), right: bd() };
// Header row: no left/right/top border, just bottom separator
const HDR_BD  = { top: noBd(), bottom: bd(), left: noBd(), right: noBd() };

// ── Cell helpers ──────────────────────────────────────────────────────────────

function hdrCell(titleHtml, colSpan) {
  return new TableCell({
    columnSpan: colSpan,
    width:   { size: CONTENT_W, type: WidthType.DXA },
    borders: HDR_BD,
    shading: { type: ShadingType.SOLID, color: '383838', fill: '383838' },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 40, bottom: 40, left: 100, right: 100 },
    children: [p(titleHtml, { bold: true, color: 'FFFFFF' })],
  });
}

function cell(paragraphs, widthTwip, extraOpts = {}) {
  return new TableCell({
    width:   { size: widthTwip, type: WidthType.DXA },
    borders: CELL_BD,
    verticalAlign: VerticalAlign.TOP,
    margins: { top: 40, bottom: 40, left: 100, right: 100 },
    children: paragraphs,
    ...extraOpts,
  });
}

// ── Column width helper ───────────────────────────────────────────────────────
// Returns an array of twip widths from fractional proportions.
function colWidths(...fracs) {
  return fracs.map(f => Math.round(CONTENT_W * f));
}

// ── Table wrapper ─────────────────────────────────────────────────────────────
function secTable(rows) {
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    rows,
  });
}

// ── Spike shading ─────────────────────────────────────────────────────────────
const SPIKE_SHADING = { type: ShadingType.SOLID, color: 'ECECEC', fill: 'ECECEC' };

// ── Spike row helper ──────────────────────────────────────────────────────────
function spikeRows(entry, widths) {
  return (entry.spikes || []).map(s =>
    new TableRow({
      children: s.cells.map((c, i) =>
        cell([p(c, {}, { alignment: AlignmentType.CENTER })], widths[i] ?? widths.at(-1),
          { shading: SPIKE_SHADING })
      ),
    })
  );
}

// Builds a row for an entryType:'row' entry — each cell gets SPIKE_SHADING.
function entryRow(e, ws) {
  const fallback = ws[ws.length - 1];
  return new TableRow({
    children: e.cells.map((c, i) =>
      cell([p(c, {}, { alignment: AlignmentType.CENTER })], ws[i] ?? fallback,
        { shading: SPIKE_SHADING })
    ),
  });
}

// ── Bullet rows helper ────────────────────────────────────────────────────────
// Every bullet point becomes its own table row (its own body cell), matching the
// reference template. The left label cell vertically merges across all of an
// entry's bullet rows (RESTART on the first, CONTINUE on the rest).
function bulletRows(leftParas, bullets, wLabel, wBody) {
  if (bullets.length === 0) {
    // No bullets — single row: label + empty body cell
    return [new TableRow({ children: [
      cell(leftParas, wLabel, HEADER_SHADING_OPT),
      cell([p('')], wBody),
    ]})];
  }
  return bullets.map((b, i) =>
    new TableRow({
      children: [
        i === 0
          ? cell(leftParas, wLabel, { ...HEADER_SHADING_OPT, verticalMerge: VerticalMergeType.RESTART })
          : cell([p('')], wLabel,   { ...HEADER_SHADING_OPT, verticalMerge: VerticalMergeType.CONTINUE }),
        cell([bulletP(b)], wBody),
      ],
    })
  );
}

// ── Section row builders ──────────────────────────────────────────────────────

// Education — 4 cols: 13% | 31% | 47% | 9%
function educationSection(section) {
  const [w0, w1, w2, w3] = colWidths(0.13, 0.31, 0.47, 0.09);
  const ws = [w0, w1, w2, w3];

  const rows = [new TableRow({ children: [hdrCell(section.title, 4)] })];

  for (const e of section.entries) {
    if (e.entryType === 'row') {
      rows.push(entryRow(e, ws));
      continue;
    }
    rows.push(...spikeRows(e, ws));
    rows.push(new TableRow({ children: [
      cell([p(e.year)],                                                   w0),
      cell([p(e.degree)],                                                 w1),
      cell([p(e.institute)],                                              w2),
      cell([p(e.score, {}, { alignment: AlignmentType.CENTER })],        w3),
    ]}));
  }
  return secTable(rows);
}

// ThreeCol (Academic Achievements / Extracurricular) — 3 cols: 13% | 78% | 9%
function threeColSection(section) {
  const [w0, w1, w2] = colWidths(0.13, 0.78, 0.09);
  const ws = [w0, w1, w2];

  const rows = [new TableRow({ children: [hdrCell(section.title, 3)] })];

  for (const e of section.entries) {
    if (e.entryType === 'row') {
      rows.push(entryRow(e, ws));
      continue;
    }
    const descParas = [
      ...(e.spikes || []).map(s => p(s.cells.join('  '), {}, { alignment: AlignmentType.CENTER })),
      p(e.description),
    ];
    rows.push(new TableRow({ children: [
      cell([p(e.category, { bold: true })],                              w0),
      cell(descParas,                                                    w1),
      cell([p(e.year, {}, { alignment: AlignmentType.CENTER })],        w2),
    ]}));
  }
  return secTable(rows);
}

// Vertical-text side-label cell (Full Time / Intern). `merge` is RESTART on the
// group's first row, CONTINUE on the rest.
function groupCell(html, widthTwip, merge) {
  return new TableCell({
    width:   { size: widthTwip, type: WidthType.DXA },
    // Darker top/bottom so the separator between Full Time / Intern reads clearly.
    borders: { top: bd('383838'), bottom: bd('383838'), left: bd(), right: bd() },
    verticalAlign: VerticalAlign.CENTER,
    textDirection: TextDirection.BOTTOM_TO_TOP_LEFT_TO_RIGHT,
    shading: SPIKE_SHADING,
    verticalMerge: merge,
    margins: { top: 40, bottom: 40, left: 40, right: 40 },
    children: merge === VerticalMergeType.CONTINUE
      ? [p('')]
      : [p(html, { bold: true }, { alignment: AlignmentType.CENTER })],
  });
}

// Work Experience.
// No side labels  → 3 cols: 28% | 47% | 25%
// With side labels → 4 cols: 6% (vertical) | 26% | 45% | 23%
function workExpSection(section) {
  const entries = section.entries;
  const hasGroups = entries.some(e => e.entryType !== 'row' && strip(e.group || '').trim());

  if (!hasGroups) {
    const [w0, w1, w2] = colWidths(0.28, 0.47, 0.25);
    const ws = [w0, w1, w2];
    const rows = [new TableRow({ children: [hdrCell(section.title, 3)] })];
    for (const e of entries) {
      if (e.entryType === 'row') { rows.push(entryRow(e, ws)); continue; }
      const compLoc = [e.company, e.location].filter(s => strip(s || '').trim()).join(', ');
      rows.push(new TableRow({ children: [
        cell([p(e.role, { bold: true })],                                           w0, HEADER_SHADING_OPT),
        cell([p(compLoc)],                                                          w1, HEADER_SHADING_OPT),
        cell([p(e.period, { italics: true }, { alignment: AlignmentType.RIGHT })], w2, HEADER_SHADING_OPT),
      ]}));
      rows.push(...spikeRows(e, ws));
      for (const b of (e.bullets || []).filter(b => strip(b).trim())) {
        rows.push(new TableRow({ children: [cell([bulletP(b)], CONTENT_W, { columnSpan: 3 })] }));
      }
    }
    return secTable(rows);
  }

  // Grouped layout: leading vertical-merged side-label column.
  const [wg, w0, w1, w2] = colWidths(0.06, 0.26, 0.45, 0.23);
  const ws = [w0, w1, w2];
  const contentW = w0 + w1 + w2;
  const rows = [new TableRow({ children: [hdrCell(section.title, 4)] })];

  // Partition into blocks mirroring the Preview component.
  const blocks = [];
  for (const e of entries) {
    if (e.entryType === 'row') { blocks.push({ kind: 'row', entry: e }); continue; }
    const key = strip(e.group || '').trim();
    const prev = blocks[blocks.length - 1];
    if (prev && prev.kind === 'entries' && prev.key === key) prev.entries.push(e);
    else blocks.push({ kind: 'entries', key, groupHtml: e.group || '', entries: [e] });
  }

  for (const block of blocks) {
    if (block.kind === 'row') { rows.push(entryRow(block.entry, [wg, w0, w1])); continue; }
    let first = true;
    for (const e of block.entries) {
      const merge = first ? VerticalMergeType.RESTART : VerticalMergeType.CONTINUE;
      const compLoc = [e.company, e.location].filter(s => strip(s || '').trim()).join(', ');
      // Job header row — carries the side-label cell
      rows.push(new TableRow({ children: [
        groupCell(block.key ? block.groupHtml : '', wg, merge),
        cell([p(e.role, { bold: true })],                                           w0, HEADER_SHADING_OPT),
        cell([p(compLoc)],                                                          w1, HEADER_SHADING_OPT),
        cell([p(e.period, { italics: true }, { alignment: AlignmentType.RIGHT })], w2, HEADER_SHADING_OPT),
      ]}));
      first = false;
      // Spike rows
      for (const s of (e.spikes || [])) {
        rows.push(new TableRow({ children: [
          groupCell('', wg, VerticalMergeType.CONTINUE),
          ...s.cells.map((c, i) => cell([p(c, {}, { alignment: AlignmentType.CENTER })], ws[i] ?? ws.at(-1), { shading: SPIKE_SHADING })),
        ]}));
      }
      // Bullet rows
      for (const b of (e.bullets || []).filter(b => strip(b).trim())) {
        rows.push(new TableRow({ children: [
          groupCell('', wg, VerticalMergeType.CONTINUE),
          cell([bulletP(b)], contentW, { columnSpan: 3 }),
        ]}));
      }
    }
  }
  return secTable(rows);
}

// Positions of Responsibility — 2 cols: 22% | 78%
function positionsSection(section) {
  const [w0, w1] = colWidths(0.22, 0.78);
  const ws = [w0, w1];

  const rows = [new TableRow({ children: [hdrCell(section.title, 2)] })];

  for (const e of section.entries) {
    if (e.entryType === 'row') {
      rows.push(entryRow(e, ws));
      continue;
    }
    rows.push(...spikeRows(e, ws));
    const leftParas = [p(e.role, { bold: true })];
    if (strip(e.org  || '').trim()) leftParas.push(p(e.org));
    if (strip(e.year || '').trim()) leftParas.push(p(e.year));
    const bullets = (e.bullets || []).filter(b => strip(b).trim());
    rows.push(...bulletRows(leftParas, bullets, w0, w1));
  }
  return secTable(rows);
}

// Custom — flexible per-entry column count with percent widths.
function customSection(section) {
  const rows = [new TableRow({ children: [hdrCell(section.title, 1)] })];

  for (const e of section.entries) {
    if (e.entryType === 'row') {
      // Spike-style row entries fill the full content width.
      rows.push(entryRow(e, [CONTENT_W]));
      continue;
    }
    const cells = (e.cells && e.cells.length) ? e.cells : [''];
    let widths = (e.widths && e.widths.length === cells.length)
      ? e.widths.map(w => Number(w) || 0)
      : cells.map(() => 100 / cells.length);
    // Guard: if widths don't sum to 100, normalize so the DOCX still renders sanely.
    const sum = widths.reduce((a, b) => a + b, 0);
    if (sum !== 100 && sum > 0) widths = widths.map(w => (w / sum) * 100);
    const twipWidths = widths.map(pct => Math.round(CONTENT_W * (pct / 100)));

    rows.push(...spikeRows(e, twipWidths));
    rows.push(new TableRow({
      children: cells.map((c, i) => cell([p(c)], twipWidths[i])),
    }));
  }
  return secTable(rows);
}

function buildSectionTable(section) {
  switch (section.type) {
    case 'education':             return educationSection(section);
    case 'academic_achievements': return threeColSection(section);
    case 'extracurricular':       return threeColSection(section);
    case 'work_experience':       return workExpSection(section);
    case 'positions':             return positionsSection(section);
    case 'custom':                return customSection(section);
    default: return null;
  }
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * exportDocx(data) → Promise<Blob>
 * Builds a .docx blob from resume data. Trigger a download in the caller.
 */
export async function exportDocx(data) {
  const { personalInfo, sections } = data;
  const children = [];

  // Name (28pt bold)
  if (strip(personalInfo.name).trim()) {
    children.push(new Paragraph({
      children: runs(personalInfo.name, { size: PT(28), bold: true }),
      spacing: { before: 0, after: 40 },
    }));
  }

  // Subheading (10pt)
  if (strip(personalInfo.subheading || '').trim()) {
    children.push(new Paragraph({
      children: runs(personalInfo.subheading),
      spacing: { before: 0, after: 80 },
    }));
  }

  // Section tables
  for (const section of sections) {
    const table = buildSectionTable(section);
    if (!table) continue;
    children.push(table);
    // A tiny spacer paragraph is required between consecutive tables in OOXML
    // to prevent Word from merging them. Uses 1pt text so it's visually invisible.
    children.push(new Paragraph({
      children: [new TextRun({ text: '', font: FONT, size: 2 })],
      spacing: { before: 0, after: 0 },
    }));
  }

  // Footer (email | phone | links)
  const footerParts = [
    personalInfo.email,
    personalInfo.phone,
    personalInfo.links,
  ].filter(s => strip(s || '').trim());

  if (footerParts.length) {
    children.push(new Paragraph({
      children: footerParts.flatMap((part, i) => [
        new TextRun({ text: strip(part), font: FONT, size: PT(10) }),
        ...(i < footerParts.length - 1
          ? [new TextRun({ text: '  |  ', font: FONT, size: PT(10) })]
          : []),
      ]),
      alignment: AlignmentType.CENTER,
      spacing: { before: 80, after: 0 },
    }));
  }

  const doc = new Document({
    sections: [{
      properties: {
        page: {
          size:   { width: PAGE_W, height: IN(11.67) },
          margin: { top: PAD_V, bottom: PAD_V, left: PAD_H, right: PAD_H },
        },
      },
      children,
    }],
  });

  return Packer.toBlob(doc);
}
