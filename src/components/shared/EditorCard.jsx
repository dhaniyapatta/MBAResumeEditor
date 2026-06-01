/**
 * EditorCard — card wrapper for a single entry in a section editor.
 *
 * Props:
 *   onRemove   — callback to delete this entry
 *   children
 */
export default function EditorCard({ onRemove, children }) {
  return (
    <div className="editor-card">
      <div className="editor-card__body">{children}</div>
      <button
        className="editor-card__remove"
        onClick={onRemove}
        title="Remove entry"
        type="button"
      >
        ✕
      </button>
    </div>
  );
}
