import { forwardRef, Fragment } from 'react';
import './template.css';

// ---------------------------------------------------------------------------
// Helper: strip HTML tags for empty-checks (we never render stripped output)
// ---------------------------------------------------------------------------
function stripHtml(html) {
  return html ? html.replace(/<[^>]+>/g, '') : '';
}

// ---------------------------------------------------------------------------
// Helper: render a list of bullet HTML strings as <ul>
// ---------------------------------------------------------------------------
function BulletList({ bullets }) {
  const items = bullets.filter(b => stripHtml(b).trim() !== '');
  if (items.length === 0) return null;
  return (
    <ul className="resume-bullets">
      {items.map((b, i) => (
        <li key={i} dangerouslySetInnerHTML={{ __html: b }} />
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Universal "Row" entry (also used for spikes).
// Always renders as a SINGLE cell spanning colCount, with the cells laid out via
// an internal flex row. This keeps spikes from introducing extra table columns
// (which would distort the section's data-row widths under table-layout: auto).
// 1 cell  → full-width, center-aligned
// 2+ cells → equal-width centered cells with vertical dividers
// ---------------------------------------------------------------------------
function RowEntry({ entry, colCount }) {
  const cells = entry.cells || [];
  const n = cells.length;
  if (n === 0) return null;

  if (n === 1) {
    return (
      <tr className="spike-row">
        <td
          colSpan={colCount}
          style={{ textAlign: 'center' }}
          dangerouslySetInnerHTML={{ __html: cells[0] }}
        />
      </tr>
    );
  }

  return (
    <tr className="spike-row">
      <td colSpan={colCount} className="spike-row__multi">
        <div className="spike-flex">
          {cells.map((cell, i) => (
            <span
              key={i}
              className="spike-flex__col"
              dangerouslySetInnerHTML={{ __html: cell }}
            />
          ))}
        </div>
      </td>
    </tr>
  );
}

// ---------------------------------------------------------------------------
// Spike rows — renders an entry's spikes as full table rows.
// Used by Education, Work Experience, Positions, Custom.
// ---------------------------------------------------------------------------
function Spikes({ entry, colCount }) {
  if (!entry.spikes?.length) return null;
  return entry.spikes.map(spike => (
    <RowEntry key={spike.id} entry={spike} colCount={colCount} />
  ));
}

// ---------------------------------------------------------------------------
// SpikeInCell — renders spikes INSIDE a description <td> as flex rows.
// Used by ThreeColSection (Academic Achievements, Extracurricular).
// ---------------------------------------------------------------------------
function SpikeInCell({ entry }) {
  if (!entry.spikes?.length) return null;
  return entry.spikes.map(spike => {
    const cells = spike.cells || [];
    const n = cells.length;
    if (n === 0) return null;
    return (
      <div key={spike.id} className="spike-in-cell">
        {cells.map((cell, i) => (
          <span
            key={i}
            className="spike-in-cell__col"
            style={{ flex: 1, textAlign: 'center' }}
            dangerouslySetInnerHTML={{ __html: cell }}
          />
        ))}
      </div>
    );
  });
}

// ---------------------------------------------------------------------------
// Wrapper: each section gets its own table so columns are independent
// ---------------------------------------------------------------------------
function SectionTable({ children }) {
  return (
    <table className="resume-table resume-section-table">
      <tbody>{children}</tbody>
    </table>
  );
}

// ---------------------------------------------------------------------------
// Section renderers
// ---------------------------------------------------------------------------

function EducationSection({ section }) {
  const colCount = 4;
  return (
    <SectionTable>
      <tr>
        <td
          className="section-header"
          colSpan={colCount}
          dangerouslySetInnerHTML={{ __html: section.title }}
        />
      </tr>
      {section.entries.map(e => {
        if (e.entryType === 'row') return <RowEntry key={e.id} entry={e} colCount={colCount} />;
        return (
          <Fragment key={e.id}>
            <Spikes entry={e} colCount={colCount} />
            <tr>
              <td style={{ width: '13%' }}                        dangerouslySetInnerHTML={{ __html: e.year }} />
              <td style={{ width: '31%' }}                        dangerouslySetInnerHTML={{ __html: e.degree }} />
              <td style={{ width: '47%' }}                        dangerouslySetInnerHTML={{ __html: e.institute }} />
              <td style={{ width: '9%', textAlign: 'center' }}    dangerouslySetInnerHTML={{ __html: e.score }} />
            </tr>
          </Fragment>
        );
      })}
    </SectionTable>
  );
}

function ThreeColSection({ section }) {
  const colCount = 3;
  return (
    <SectionTable>
      <tr>
        <td
          className="section-header"
          colSpan={colCount}
          dangerouslySetInnerHTML={{ __html: section.title }}
        />
      </tr>
      {section.entries.map(e => {
        if (e.entryType === 'row') return <RowEntry key={e.id} entry={e} colCount={colCount} />;
        return (
          <tr key={e.id}>
            <td style={{ width: '13%', fontWeight: 'bold' }} dangerouslySetInnerHTML={{ __html: e.category }} />
            <td style={{ width: '78%' }}>
              {/* Spikes appear at the top of the description cell */}
              <SpikeInCell entry={e} />
              <span dangerouslySetInnerHTML={{ __html: e.description }} />
            </td>
            <td style={{ width: '9%', textAlign: 'center' }} dangerouslySetInnerHTML={{ __html: e.year }} />
          </tr>
        );
      })}
    </SectionTable>
  );
}

// Count how many <tr> rows a non-row work entry produces (header + spikes + bullets)
function workEntryRowCount(e) {
  let n = 1; // header row
  n += e.spikes?.length || 0;
  if (e.bullets?.some(b => stripHtml(b).trim())) n += 1;
  return n;
}

function WorkExperienceSection({ section }) {
  const entries = section.entries;
  // Side-label (group) is active if any non-row entry has a non-empty group
  const hasGroups = entries.some(e => e.entryType !== 'row' && stripHtml(e.group || '').trim());
  const CONTENT_COLS = 3;
  const colCount = hasGroups ? CONTENT_COLS + 1 : CONTENT_COLS;

  // Partition entries into blocks: consecutive non-row entries that share the same
  // group key merge into one rotated side cell; row entries stand alone.
  const blocks = [];
  for (const e of entries) {
    if (e.entryType === 'row') {
      blocks.push({ kind: 'row', entry: e });
      continue;
    }
    const key = stripHtml(e.group || '').trim();
    const prev = blocks[blocks.length - 1];
    if (prev && prev.kind === 'entries' && prev.key === key) {
      prev.entries.push(e);
    } else {
      blocks.push({ kind: 'entries', key, groupHtml: e.group || '', entries: [e] });
    }
  }

  const rows = [
    <tr key="hdr">
      <td className="section-header" colSpan={colCount} dangerouslySetInnerHTML={{ __html: section.title }} />
    </tr>,
  ];

  for (const block of blocks) {
    if (block.kind === 'row') {
      rows.push(<RowEntry key={block.entry.id} entry={block.entry} colCount={colCount} />);
      continue;
    }
    const totalRows = block.entries.reduce((s, e) => s + workEntryRowCount(e), 0);
    let groupPlaced = false;
    for (const e of block.entries) {
      const companyLocation = [e.company, e.location]
        .filter(s => stripHtml(s || '').trim())
        .join(', ');
      let groupCell = null;
      if (hasGroups && !groupPlaced) {
        groupCell = block.key
          ? <td className="work-group-label" rowSpan={totalRows}><span dangerouslySetInnerHTML={{ __html: block.groupHtml }} /></td>
          : <td className="work-group-label work-group-label--empty" rowSpan={totalRows} />;
        groupPlaced = true;
      }
      // Job header row
      rows.push(
        <tr key={e.id + '-h'} className="work-entry-header">
          {groupCell}
          <td style={{ width: '28%', fontWeight: 'bold' }}                       dangerouslySetInnerHTML={{ __html: e.role }} />
          <td style={{ width: '47%' }}                                            dangerouslySetInnerHTML={{ __html: companyLocation }} />
          <td style={{ width: '25%', textAlign: 'right', fontStyle: 'italic' }}  dangerouslySetInnerHTML={{ __html: e.period }} />
        </tr>
      );
      // Spikes — between header row and bullets. The group column is covered by the
      // header cell's rowSpan, so spikes/bullets only span the content columns.
      if (e.spikes?.length) {
        for (const spike of e.spikes) {
          rows.push(<RowEntry key={spike.id} entry={spike} colCount={CONTENT_COLS} />);
        }
      }
      if (e.bullets?.some(b => stripHtml(b).trim())) {
        rows.push(
          <tr key={e.id + '-b'}>
            <td colSpan={CONTENT_COLS}><BulletList bullets={e.bullets} /></td>
          </tr>
        );
      }
    }
  }

  return <SectionTable>{rows}</SectionTable>;
}

function PositionsSection({ section }) {
  const colCount = 2;
  return (
    <SectionTable>
      <tr>
        <td
          className="section-header"
          colSpan={colCount}
          dangerouslySetInnerHTML={{ __html: section.title }}
        />
      </tr>
      {section.entries.map(e => {
        if (e.entryType === 'row') return <RowEntry key={e.id} entry={e} colCount={colCount} />;
        return (
          <Fragment key={e.id}>
            <Spikes entry={e} colCount={colCount} />
            <tr>
              <td className="entry-label-cell" style={{ width: '22%', fontWeight: 'bold', verticalAlign: 'top' }}>
                <div dangerouslySetInnerHTML={{ __html: e.role }} />
                {stripHtml(e.org  || '').trim() && (
                  <div style={{ fontWeight: 'normal', fontSize: '10pt' }} dangerouslySetInnerHTML={{ __html: e.org }} />
                )}
                {stripHtml(e.year || '').trim() && (
                  <div style={{ fontWeight: 'normal', fontSize: '10pt' }} dangerouslySetInnerHTML={{ __html: e.year }} />
                )}
              </td>
              <td style={{ width: '78%' }}><BulletList bullets={e.bullets} /></td>
            </tr>
          </Fragment>
        );
      })}
    </SectionTable>
  );
}

function CustomSection({ section }) {
  // Each entry is a single colSpan'd row containing its own flex layout, so
  // every entry can have its own column count and per-column percent widths
  // without fighting the table's column algorithm.
  const colCount = 1;
  return (
    <SectionTable>
      <tr>
        <td
          className="section-header"
          colSpan={colCount}
          dangerouslySetInnerHTML={{ __html: section.title }}
        />
      </tr>
      {section.entries.map(e => {
        if (e.entryType === 'row') return <RowEntry key={e.id} entry={e} colCount={colCount} />;
        const cells = e.cells || [''];
        const widths = (e.widths && e.widths.length === cells.length)
          ? e.widths
          : cells.map(() => 100 / cells.length);
        return (
          <Fragment key={e.id}>
            <Spikes entry={e} colCount={colCount} />
            <tr>
              <td colSpan={colCount} className="custom-entry-cell">
                <div className="custom-flex">
                  {cells.map((c, i) => (
                    <span
                      key={i}
                      className="custom-flex__col"
                      style={{ width: `${widths[i]}%` }}
                      dangerouslySetInnerHTML={{ __html: c }}
                    />
                  ))}
                </div>
              </td>
            </tr>
          </Fragment>
        );
      })}
    </SectionTable>
  );
}

// ---------------------------------------------------------------------------
// Section router
// ---------------------------------------------------------------------------
function Section({ section }) {
  switch (section.type) {
    case 'education':             return <EducationSection      section={section} />;
    case 'academic_achievements': return <ThreeColSection       section={section} />;
    case 'extracurricular':       return <ThreeColSection       section={section} />;
    case 'work_experience':       return <WorkExperienceSection section={section} />;
    case 'positions':             return <PositionsSection      section={section} />;
    case 'custom':                return <CustomSection         section={section} />;
    default:                      return null;
  }
}

// ---------------------------------------------------------------------------
// Preview — pure display component, forwardRef for PDF capture
// ---------------------------------------------------------------------------
const Preview = forwardRef(function Preview({ data }, ref) {
  const { personalInfo, sections } = data;

  // Build footer parts (preserve HTML, filter empty)
  const footerParts = [
    personalInfo.email,
    personalInfo.phone,
    personalInfo.links,
  ].filter(s => stripHtml(s || '').trim());

  return (
    <div className="resume-page" ref={ref}>
      <div className="resume-header">
        {stripHtml(personalInfo.name).trim() && (
          <div className="resume-name" dangerouslySetInnerHTML={{ __html: personalInfo.name }} />
        )}
        {stripHtml(personalInfo.subheading).trim() && (
          <div className="resume-subheading" dangerouslySetInnerHTML={{ __html: personalInfo.subheading }} />
        )}
      </div>

      {sections.map(section => <Section key={section.id} section={section} />)}

      {footerParts.length > 0 && (
        <div className="resume-footer">
          {footerParts.map((part, i) => (
            <Fragment key={i}>
              <span dangerouslySetInnerHTML={{ __html: part }} />
              {i < footerParts.length - 1 && <span className="footer-sep">  |  </span>}
            </Fragment>
          ))}
        </div>
      )}
    </div>
  );
});

export default Preview;
