import { useRef } from 'react';
import { moveItem } from './utils';

/**
 * DraggableList — renders children as a drag-and-drop reorderable list.
 * Uses HTML5 drag API, no external dependencies.
 *
 * Props:
 *   items        — array of items (must have .id)
 *   onReorder    — callback(newItems)
 *   renderItem   — (item, index) => ReactNode
 *   className    — optional wrapper className
 */
export default function DraggableList({ items, onReorder, renderItem, className = '' }) {
  const dragIndex = useRef(null);

  function handleDragStart(e, index) {
    dragIndex.current = index;
    e.dataTransfer.effectAllowed = 'move';
    // ghost image: transparent (handled by CSS opacity on drag)
    e.currentTarget.classList.add('dragging');
  }

  function handleDragEnd(e) {
    dragIndex.current = null;
    e.currentTarget.classList.remove('dragging');
  }

  function handleDragOver(e, index) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragIndex.current === null || dragIndex.current === index) return;
    const newItems = moveItem(items, dragIndex.current, index);
    dragIndex.current = index;
    onReorder(newItems);
  }

  function handleDrop(e) {
    e.preventDefault();
  }

  return (
    <div className={`draggable-list ${className}`}>
      {items.map((item, index) => (
        <div
          key={item.id}
          className="draggable-item"
          draggable
          onDragStart={(e) => handleDragStart(e, index)}
          onDragEnd={handleDragEnd}
          onDragOver={(e) => handleDragOver(e, index)}
          onDrop={handleDrop}
        >
          <span className="drag-handle" title="Drag to reorder">⠿</span>
          <div className="draggable-item-content">
            {renderItem(item, index)}
          </div>
        </div>
      ))}
    </div>
  );
}
