import { useState, useRef, useEffect } from 'react';
import SidebarAccordion from '../shared/SidebarAccordion';
import EditorCard from '../shared/EditorCard';
import DraggableList from '../shared/DraggableList';
import { generateId, stripHtml } from '../shared/utils';
import { SECTION_TYPES, emptyEntry, emptyRowEntry, defaultLabels } from './config';

// ---------------------------------------------------------------------------
// HTML ↔ bullets helpers
// ---------------------------------------------------------------------------
function htmlToBullets(html) {
  if (!html || html === '<br>' || html === '<br/>') return [''];
  const parts = html.split(/<br\s*\/?>/i);
  // Trim trailing empty strings
  while (parts.length > 1 && parts[parts.length - 1] === '') parts.pop();
  return parts.length > 0 ? parts : [''];
}

function bulletsToHtml(bullets) {
  return (bullets || ['']).join('<br>');
}

// ---------------------------------------------------------------------------
// RichField — contentEditable div with Cmd/Ctrl+B and Cmd/Ctrl+I shortcuts
// Keep LabelInput below as a plain <input> — it's UI-only, not resume content.
// ---------------------------------------------------------------------------
function RichField({ label, value, onChange, multiline = false, placeholder = '' }) {
  const ref = useRef(null);
  const lastEmitted = useRef(null); // null = not yet initialized

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (lastEmitted.current === null) {
      // Initial mount — set content without triggering onChange
      el.innerHTML = value || '';
      lastEmitted.current = value;
    } else if (value !== lastEmitted.current) {
      // External update (e.g. loading saved data) — resync
      el.innerHTML = value || '';
      lastEmitted.current = value;
    }
    // If value === lastEmitted, user typed this themselves — leave cursor alone
  }, [value]);

  function handleKeyDown(e) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
      e.preventDefault();
      document.execCommand('bold');
    } else if ((e.metaKey || e.ctrlKey) && e.key === 'i') {
      e.preventDefault();
      document.execCommand('italic');
    } else if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      const url = window.prompt('Enter URL (e.g. https://github.com/yourname):');
      if (!url) return;
      const sel = window.getSelection();
      if (sel && sel.toString()) {
        document.execCommand('createLink', false, url);
      } else {
        document.execCommand('insertHTML', false, `<a href="${url}">${url}</a>`);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (multiline) {
        document.execCommand('insertLineBreak'); // inserts <br>, not <div>
      }
      // single-line: swallow Enter entirely
    }
  }

  function handleInput(e) {
    let html = e.currentTarget.innerHTML;
    // Chrome leaves a lone <br> when you delete all content
    if (html === '<br>' || html === '<br/>') html = '';
    lastEmitted.current = html;
    onChange(html);
  }

  function handlePaste(e) {
    e.preventDefault();
    let text = e.clipboardData.getData('text/plain');
    if (!multiline) text = text.replace(/[\r\n]+/g, ' ');
    document.execCommand('insertText', false, text);
  }

  return (
    <div className="field">
      {label && <label className="field__label">{label}</label>}
      <div
        ref={ref}
        className={`field__input rich-field${multiline ? ' rich-field--multi' : ''}`}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onKeyDown={handleKeyDown}
        onInput={handleInput}
        onPaste={handlePaste}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// LabelInput — plain <input> for the "Rename fields" UI (not resume content)
// ---------------------------------------------------------------------------
function LabelInput({ value, onChange }) {
  return (
    <input
      className="field__input label-chip"
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      title="Rename this field"
    />
  );
}

// ---------------------------------------------------------------------------
// Section labels editor — shown at the top of each section accordion
// ---------------------------------------------------------------------------
function SectionLabelsEditor({ labels, onChangeLabels }) {
  const [open, setOpen] = useState(false);
  const keys = Object.keys(labels).filter(k => k !== 'bullets');

  if (keys.length === 0) return null;

  return (
    <div className="labels-editor">
      <button
        className="btn btn--ghost btn--sm labels-toggle"
        type="button"
        onClick={() => setOpen(o => !o)}
      >
        {open ? '▾' : '▸'} Rename fields
      </button>
      {open && (
        <div className="labels-grid">
          {keys.map(key => (
            <div key={key} className="labels-grid__row">
              <span className="labels-grid__key">{key}</span>
              <LabelInput
                value={labels[key]}
                onChange={v => onChangeLabels({ ...labels, [key]: v })}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Per-section entry editors — all receive `labels` for their field names
// ---------------------------------------------------------------------------
function EducationEntryEditor({ entry, onChange, labels: L }) {
  return (
    <div className="entry-grid entry-grid--4">
      <RichField label={L.year}      value={entry.year}      onChange={v => onChange({ year: v })}      placeholder="2017–2019" />
      <RichField label={L.degree}    value={entry.degree}    onChange={v => onChange({ degree: v })}    placeholder="PGDM" />
      <RichField label={L.institute} value={entry.institute} onChange={v => onChange({ institute: v })} placeholder="IIM Lucknow" />
      <RichField label={L.score}     value={entry.score}     onChange={v => onChange({ score: v })}     placeholder="80.50" />
    </div>
  );
}

function ThreeColEntryEditor({ entry, onChange, labels: L }) {
  return (
    <div className="entry-grid entry-grid--3">
      <RichField label={L.category}    value={entry.category}    onChange={v => onChange({ category: v })}    placeholder="e.g. Certifications" />
      <RichField label={L.description} value={entry.description} onChange={v => onChange({ description: v })} placeholder="Description" />
      <RichField label={L.year}        value={entry.year}        onChange={v => onChange({ year: v })}        placeholder="2015" />
    </div>
  );
}

function WorkExperienceEntryEditor({ entry, onChange, labels: L }) {
  return (
    <div className="entry-grid entry-grid--2">
      <RichField label={`${L.group} (vertical group, e.g. Full Time / Intern)`} value={entry.group} onChange={v => onChange({ group: v })} placeholder="e.g. Full Time" />
      <RichField label={L.role}     value={entry.role}     onChange={v => onChange({ role: v })}     placeholder="e.g. Business Analyst" />
      <RichField label={L.company}  value={entry.company}  onChange={v => onChange({ company: v })}  placeholder="e.g. Delta Partners" />
      <RichField label={L.location} value={entry.location} onChange={v => onChange({ location: v })} placeholder="e.g. Dubai" />
      <RichField label={L.period}   value={entry.period}   onChange={v => onChange({ period: v })}   placeholder="e.g. Aug '15 – Apr '17" />
      <RichField
        label="Points (one per line)"
        value={bulletsToHtml(entry.bullets)}
        onChange={html => onChange({ bullets: htmlToBullets(html) })}
        multiline
        placeholder="Each line becomes one bullet point"
      />
    </div>
  );
}

function PositionsEntryEditor({ entry, onChange, labels: L }) {
  return (
    <div className="entry-grid entry-grid--2">
      <RichField label={L.role} value={entry.role} onChange={v => onChange({ role: v })} placeholder="e.g. Editor" />
      <RichField label={L.org}  value={entry.org}  onChange={v => onChange({ org: v })}  placeholder="e.g. Metamorphosis" />
      <RichField label={L.year} value={entry.year} onChange={v => onChange({ year: v })} placeholder="2013" />
      <RichField
        label="Points (one per line)"
        value={bulletsToHtml(entry.bullets)}
        onChange={html => onChange({ bullets: htmlToBullets(html) })}
        multiline
        placeholder="Each line becomes one bullet point"
      />
    </div>
  );
}

function CustomEntryEditor({ entry, onChange }) {
  const cells = entry.cells && entry.cells.length ? entry.cells : [''];
  const widths = (entry.widths && entry.widths.length === cells.length)
    ? entry.widths
    : cells.map(() => Math.round(100 / cells.length));
  const n = cells.length;
  const total = widths.reduce((a, b) => a + (Number(b) || 0), 0);
  const valid = total === 100;

  function setColCount(count) {
    const newCells = Array.from({ length: count }, (_, i) => cells[i] ?? '');
    const base = Math.floor(100 / count);
    const newWidths = Array.from({ length: count }, () => base);
    newWidths[count - 1] += 100 - base * count;
    onChange({ cells: newCells, widths: newWidths });
  }

  function setCell(i, v) {
    const next = [...cells];
    next[i] = v;
    onChange({ cells: next });
  }

  function setWidth(i, v) {
    const num = Math.max(0, Math.min(100, Number(v) || 0));
    const next = [...widths];
    next[i] = num;
    onChange({ widths: next });
  }

  function autoBalance() {
    const base = Math.floor(100 / n);
    const next = Array.from({ length: n }, () => base);
    next[n - 1] += 100 - base * n;
    onChange({ widths: next });
  }

  return (
    <div>
      {/* Column count picker — same UX as spike rows */}
      <div className="row-cell-picker">
        <span className="row-cell-picker__label">Columns:</span>
        {[1, 2, 3, 4].map(c => (
          <button
            key={c}
            type="button"
            className={`row-cell-btn ${n === c ? 'row-cell-btn--active' : ''}`}
            onClick={() => setColCount(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Per-column width inputs + 100% validator */}
      <div className="width-editor">
        <div className="width-editor__row">
          {widths.map((w, i) => (
            <label key={i} className="width-editor__field">
              <span className="width-editor__label">Col {i + 1}</span>
              <span className="width-editor__input-wrap">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={w}
                  onChange={e => setWidth(i, e.target.value)}
                  className="width-editor__input"
                />
                <span className="width-editor__pct">%</span>
              </span>
            </label>
          ))}
        </div>
        <div className={`width-editor__total ${valid ? 'width-editor__total--ok' : 'width-editor__total--err'}`}>
          <span>Total: <b>{total}%</b> {valid ? '✓' : `(must equal 100%)`}</span>
          {!valid && (
            <button type="button" className="btn btn--ghost btn--xs" onClick={autoBalance}>
              Auto-balance
            </button>
          )}
        </div>
      </div>

      {/* Cell content fields */}
      <div className="row-cells-grid" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
        {cells.map((c, i) => (
          <RichField
            key={i}
            label={`Cell ${i + 1}`}
            value={c}
            onChange={v => setCell(i, v)}
            multiline
            placeholder="Content"
          />
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Row entry editor — works for any section type (rows + spikes)
// ---------------------------------------------------------------------------
function RowEntryEditor({ entry, onChange }) {
  const cells = entry.cells || [];
  const n = cells.length;

  function setCellCount(count) {
    const newCells = Array.from({ length: count }, (_, i) => cells[i] ?? '');
    onChange({ cells: newCells });
  }

  function setCell(i, v) {
    const newCells = [...cells];
    newCells[i] = v;
    onChange({ cells: newCells });
  }

  return (
    <div>
      {/* Cell count picker */}
      <div className="row-cell-picker">
        <span className="row-cell-picker__label">Columns:</span>
        {[1, 2, 3, 4].map(c => (
          <button
            key={c}
            type="button"
            className={`row-cell-btn ${n === c ? 'row-cell-btn--active' : ''}`}
            onClick={() => setCellCount(c)}
          >
            {c}
          </button>
        ))}
        <span className="row-cell-picker__hint">
          {n === 1 ? 'full-width' : 'centered cells'}
        </span>
      </div>

      {/* Cell inputs */}
      <div className="row-cells-grid" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
        {cells.map((cell, i) => (
          <RichField
            key={i}
            label={n === 1 ? 'Text' : `Cell ${i + 1}`}
            value={cell}
            onChange={v => setCell(i, v)}
            placeholder={
              n === 1 ? 'Full-width text…' :
              i === 0 ? 'e.g. Business Analyst' :
              i === n - 1 ? "e.g. Aug '15 – Apr '17" :
              'e.g. Delta Partners, Dubai'
            }
          />
        ))}
      </div>
    </div>
  );
}

function EntryEditor({ type, entry, onChange, labels }) {
  if (entry.entryType === 'row') {
    return <RowEntryEditor entry={entry} onChange={onChange} />;
  }
  switch (type) {
    case 'education':             return <EducationEntryEditor       entry={entry} onChange={onChange} labels={labels} />;
    case 'academic_achievements': return <ThreeColEntryEditor        entry={entry} onChange={onChange} labels={labels} />;
    case 'extracurricular':       return <ThreeColEntryEditor        entry={entry} onChange={onChange} labels={labels} />;
    case 'work_experience':       return <WorkExperienceEntryEditor  entry={entry} onChange={onChange} labels={labels} />;
    case 'positions':             return <PositionsEntryEditor       entry={entry} onChange={onChange} labels={labels} />;
    case 'custom':                return <CustomEntryEditor          entry={entry} onChange={onChange} labels={labels} />;
    default:                      return null;
  }
}

// ---------------------------------------------------------------------------
// Single section card (inside the draggable list)
// ---------------------------------------------------------------------------
function SectionCard({ section, onUpdateSection, onDeleteSection }) {
  const labels = { ...defaultLabels(section.type), ...(section.labels || {}) };

  function updateEntry(entryId, patch) {
    onUpdateSection({
      entries: section.entries.map(e =>
        e.id === entryId ? { ...e, ...patch } : e
      ),
    });
  }

  function addEntry() {
    onUpdateSection({ entries: [...section.entries, emptyEntry(section.type)] });
  }

  function addRowEntry() {
    onUpdateSection({ entries: [...section.entries, emptyRowEntry()] });
  }

  function removeEntry(entryId) {
    onUpdateSection({ entries: section.entries.filter(e => e.id !== entryId) });
  }

  function addSpike(entryId) {
    onUpdateSection({
      entries: section.entries.map(e =>
        e.id === entryId
          ? { ...e, spikes: [...(e.spikes || []), emptyRowEntry()] }
          : e
      ),
    });
  }

  function updateSpike(entryId, spikeId, patch) {
    onUpdateSection({
      entries: section.entries.map(e =>
        e.id === entryId
          ? { ...e, spikes: (e.spikes || []).map(s => s.id === spikeId ? { ...s, ...patch } : s) }
          : e
      ),
    });
  }

  function removeSpike(entryId, spikeId) {
    onUpdateSection({
      entries: section.entries.map(e =>
        e.id === entryId
          ? { ...e, spikes: (e.spikes || []).filter(s => s.id !== spikeId) }
          : e
      ),
    });
  }

  return (
    <SidebarAccordion
      title={stripHtml(section.title) || 'Untitled Section'}
      defaultOpen={false}
      actions={
        <button className="btn btn--danger btn--xs" onClick={onDeleteSection} title="Delete section">
          Delete
        </button>
      }
    >
      {/* Section title editor */}
      <RichField
        label="Section Title"
        value={section.title}
        onChange={v => onUpdateSection({ title: v })}
      />

      {/* Rename fields */}
      <SectionLabelsEditor
        labels={labels}
        onChangeLabels={newLabels => onUpdateSection({ labels: newLabels })}
      />

      {/* Entries */}
      {section.entries.map(entry => (
        <EditorCard key={entry.id} onRemove={() => removeEntry(entry.id)}>
          {/* ---- Spikes (shown above the entry fields) ---- */}
          {entry.entryType !== 'row' && (
            <div className="spikes-zone">
              {(entry.spikes || []).map((spike, si) => (
                <div key={spike.id} className="spike-item">
                  <div className="spike-item__header">
                    <span className="spike-item__label">↑ Spike {si + 1}</span>
                    <button
                      type="button"
                      className="spike-item__remove"
                      onClick={() => removeSpike(entry.id, spike.id)}
                    >✕</button>
                  </div>
                  <RowEntryEditor
                    entry={spike}
                    onChange={patch => updateSpike(entry.id, spike.id, patch)}
                  />
                </div>
              ))}
              <button
                type="button"
                className="btn btn--ghost btn--xs spike-add-btn"
                onClick={() => addSpike(entry.id)}
              >
                + Add Spike
              </button>
              {(entry.spikes || []).length > 0 && <div className="spike-divider" />}
            </div>
          )}

          {/* ---- Entry-specific fields ---- */}
          <EntryEditor
            type={section.type}
            entry={entry}
            labels={labels}
            onChange={patch => updateEntry(entry.id, patch)}
          />
        </EditorCard>
      ))}

      <div className="add-entry-row">
        <button className="btn btn--secondary btn--sm" onClick={addEntry}>
          + Add Entry
        </button>
        <button className="btn btn--ghost btn--sm add-row-btn" onClick={addRowEntry} title="Add a header-style row with 1–4 cells">
          + Add Row
        </button>
      </div>
    </SidebarAccordion>
  );
}

// ---------------------------------------------------------------------------
// Add Section dropdown
// ---------------------------------------------------------------------------
function AddSectionDropdown({ onAdd }) {
  const [open, setOpen] = useState(false);

  function handleSelect(type) {
    const def = SECTION_TYPES.find(t => t.type === type);
    onAdd({
      id: generateId('sec'),
      type,
      title: def ? def.label.toUpperCase() : 'NEW SECTION',
      labels: defaultLabels(type),
      entries: [emptyEntry(type)],
    });
    setOpen(false);
  }

  return (
    <div className="add-section-wrapper">
      <button className="btn btn--primary btn--full" onClick={() => setOpen(o => !o)}>
        + Add Section
      </button>
      {open && (
        <div className="add-section-menu">
          {SECTION_TYPES.map(({ type, label }) => (
            <button
              key={type}
              className="add-section-menu__item"
              onClick={() => handleSelect(type)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Form
// ---------------------------------------------------------------------------
export default function Form({ data, onChange }) {
  const { personalInfo, sections } = data;

  function updatePersonalInfo(patch) {
    onChange({ personalInfo: { ...personalInfo, ...patch } });
  }

  function updateSection(sectionId, patch) {
    onChange({
      sections: sections.map(s => s.id === sectionId ? { ...s, ...patch } : s),
    });
  }

  function deleteSection(sectionId) {
    onChange({ sections: sections.filter(s => s.id !== sectionId) });
  }

  function addSection(newSection) {
    onChange({ sections: [...sections, newSection] });
  }

  function reorderSections(newSections) {
    onChange({ sections: newSections });
  }

  return (
    <div className="form-sidebar">
      {/* Personal Info */}
      <SidebarAccordion title="Personal Info" defaultOpen={true}>
        <RichField label="Full Name"  value={personalInfo.name}       onChange={v => updatePersonalInfo({ name: v })}       placeholder="JOHN DOE" />
        <RichField label="Subheading" value={personalInfo.subheading} onChange={v => updatePersonalInfo({ subheading: v })} placeholder="Male, 24" />
        <RichField label="Email"      value={personalInfo.email}      onChange={v => updatePersonalInfo({ email: v })}      placeholder="john@example.com" />
        <RichField label="Phone"      value={personalInfo.phone}      onChange={v => updatePersonalInfo({ phone: v })}      placeholder="+91 99999 99999" />
        <RichField label="Links (⌘/Ctrl+K to insert)"
                   value={personalInfo.links}
                   onChange={v => updatePersonalInfo({ links: v })}
                   placeholder="GitHub  |  LinkedIn" />
      </SidebarAccordion>

      {/* Sections */}
      <div className="sections-label">Sections <span className="hint">(drag ⠿ to reorder)</span></div>

      <DraggableList
        items={sections}
        onReorder={reorderSections}
        renderItem={(section) => (
          <SectionCard
            section={section}
            onUpdateSection={patch => updateSection(section.id, patch)}
            onDeleteSection={() => deleteSection(section.id)}
          />
        )}
      />

      <AddSectionDropdown onAdd={addSection} />
    </div>
  );
}
