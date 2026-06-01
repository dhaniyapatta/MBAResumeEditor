import { useRef, useEffect, useCallback, useState } from 'react';
import Preview from './components/ResumeTemplate/Preview';
import Form from './components/ResumeTemplate/Form';
import { sampleData, emptyData } from './components/ResumeTemplate/config';
import { exportDocx } from './components/ResumeTemplate/docxExport';

const STORAGE_KEY = 'resume-editor-data';

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return migrate(JSON.parse(raw));
  } catch {
    return null;
  }
}

// Normalize older payloads (localStorage or JSON import) to the current shape.
function migrate(data) {
  if (!data) return data;
  // pcomNo → links
  if (data.personalInfo) {
    const p = data.personalInfo;
    if (p.pcomNo !== undefined && p.links === undefined) {
      data.personalInfo = { ...p, links: p.pcomNo };
      delete data.personalInfo.pcomNo;
    }
  }
  // Custom entry: { label, description } → { cells, widths }
  if (Array.isArray(data.sections)) {
    for (const sec of data.sections) {
      if (sec.type !== 'custom' || !Array.isArray(sec.entries)) continue;
      sec.entries = sec.entries.map(e => {
        if (e.entryType === 'row') return e;
        if (Array.isArray(e.cells)) return e;
        const hasLabel = (e.label || '').trim();
        const cells  = hasLabel ? [e.label || '', e.description || ''] : [e.description || ''];
        const widths = hasLabel ? [22, 78] : [100];
        const next = { id: e.id, cells, widths };
        if (e.spikes) next.spikes = e.spikes;
        return next;
      });
    }
  }
  return data;
}

export default function App() {
  const [data, setData] = useState(() => loadFromStorage() || sampleData);
  const [previewMode, setPreviewMode] = useState(false);
  const [compactScale, setCompactScale] = useState(0.35);
  const [showHelp, setShowHelp] = useState(false);

  // pdfRef → hidden full-size element, always used for PDF export (unaffected by zoom)
  const pdfRef = useRef(null);
  // compactPaneRef → used to measure available width in edit mode
  const compactPaneRef = useRef(null);
  const fileInputRef = useRef(null);

  // Autosave on every change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch { /* quota exceeded */ }
  }, [data]);

  // Recompute zoom scale whenever the compact preview pane resizes
  useEffect(() => {
    if (previewMode) return;
    const pane = compactPaneRef.current;
    if (!pane) return;

    function compute() {
      // .resume-page width is 8.25in; at CSS reference pixels (96dpi) = 792px
      const RESUME_PX = 8.25 * 96;
      const available = pane.clientWidth - 24; // subtract padding
      setCompactScale(Math.max(0.1, Math.min(available / RESUME_PX, 1)));
    }

    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(pane);
    return () => ro.disconnect();
  }, [previewMode]);

  const onChange = useCallback((patch) => {
    setData(prev => ({ ...prev, ...patch }));
  }, []);

  // ---- PDF Export (always captures from the hidden full-size pdfRef) ----------
  async function handleExportPDF() {
    const html2pdf = (await import('html2pdf.js')).default;
    const element = pdfRef.current;
    if (!element) return;
    const opt = {
      margin: 0,
      filename: `${data.personalInfo.name || 'resume'}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'in', format: [8.25, 11.67], orientation: 'portrait' },
    };
    html2pdf().set(opt).from(element).save();
  }

  // ---- DOCX Export ------------------------------------------------------------
  async function handleExportDocx() {
    try {
      const blob = await exportDocx(data);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${data.personalInfo.name || 'resume'}.docx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('DOCX export failed:', err);
      alert('DOCX export failed. See console for details.');
    }
  }

  // ---- JSON Export ------------------------------------------------------------
  function handleExportJSON() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'resume.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  // ---- JSON Import ------------------------------------------------------------
  function handleImportJSON(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const imported = migrate(JSON.parse(ev.target.result));
        setData(imported);
      } catch {
        alert('Invalid JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  // ---- Reset / New ------------------------------------------------------------
  function handleReset() {
    if (window.confirm('Reset to sample data? This will overwrite your current resume.')) {
      setData(sampleData);
    }
  }

  function handleNew() {
    if (window.confirm('Start a blank resume? This will overwrite your current resume.')) {
      setData(emptyData());
    }
  }

  return (
    <div className={`app-layout ${previewMode ? 'app-layout--preview' : 'app-layout--edit'}`}>

      {/* Hidden full-size resume — only used for PDF export, never visible */}
      <div className="pdf-capture-zone">
        <Preview ref={pdfRef} data={data} />
      </div>

      {/* ── Sidebar ── */}
      <aside className="app-sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Resume Builder</h1>
          <div className="sidebar-actions">
            <button
              className={`btn ${previewMode ? 'btn--accent' : 'btn--outline-accent'}`}
              onClick={() => setPreviewMode(m => !m)}
            >
              {previewMode ? '✏️ Edit' : '👁 Preview'}
            </button>
            <button className="btn btn--primary" onClick={handleExportPDF}>⬇ PDF</button>
            <button className="btn btn--primary" onClick={handleExportDocx}>⬇ DOCX</button>
            <button className="btn btn--secondary" onClick={handleExportJSON}>⬇ JSON</button>
            <button className="btn btn--secondary" onClick={() => fileInputRef.current?.click()}>⬆ Import</button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={handleImportJSON}
            />
          </div>
          <div className="sidebar-actions sidebar-actions--secondary">
            <button className="btn btn--ghost btn--sm" onClick={handleReset}>Load Sample</button>
            <button className="btn btn--ghost btn--sm" onClick={handleNew}>New Blank</button>
            <button className="btn btn--outline-accent btn--sm" onClick={() => setShowHelp(true)}>How To Use</button>
          </div>
        </div>

        <div className="sidebar-scroll">
          <Form data={data} onChange={onChange} />
        </div>
      </aside>

      {/* ── Preview pane ── */}
      <main className="app-preview" ref={compactPaneRef}>
        {previewMode ? (
          /* Full preview — scrollable, centred, full size */
          <div className="preview-scroller">
            <div className="preview-shadow">
              <Preview data={data} />
            </div>
          </div>
        ) : (
          /* Compact preview — zoomed to fit 25% pane */
          <div className="preview-compact">
            <div className="preview-compact__label">Preview</div>
            <div
              className="preview-compact__sheet"
              style={{ zoom: compactScale }}
            >
              <Preview data={data} />
            </div>
          </div>
        )}
      </main>

      {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
    </div>
  );
}

function HelpModal({ onClose }) {
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose(); }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="help-modal-backdrop" onClick={onClose}>
      <div className="help-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="help-modal__header">
          <h2 className="help-modal__title">How To Use</h2>
          <button className="help-modal__close" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="help-modal__body">
          <p>
            This resume builder is used to build <b>generic MBA templates</b>.
          </p>
          <ul>
            <li>
              Add several types of <b>subsections</b> and rename them to fit your needs — the sample
              resume showcases every section type (<b>1-column</b>, <b>2-column</b>, and <b>3-column</b>).
            </li>
            <li>
              Each entry supports <b>spikes</b> — highlighted header-style rows you can insert above
              an entry to call out a sub-heading.
            </li>
            <li>
              The editor supports inline formatting: <b>⌘/Ctrl + B</b> for bold,
              <b> ⌘/Ctrl + I</b> for italics, and <b>⌘/Ctrl + K</b> to insert a link.
            </li>
            <li>
              Use the <b>Side Label</b> field in Work Experience to group entries vertically
              (e.g. <i>Full Time</i> / <i>Intern</i>).
            </li>
          </ul>
        </div>
        <div className="help-modal__footer">
          <button className="btn btn--primary btn--sm" onClick={onClose}>Got it</button>
        </div>
      </div>
    </div>
  );
}
