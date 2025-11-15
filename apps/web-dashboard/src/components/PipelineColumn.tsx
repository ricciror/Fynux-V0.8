// apps/web-dashboard/src/components/PipelineColumn.tsx
import React from 'react';
import { useDroppable } from '@dnd-kit/core';

interface PipelineColumnProps {
  id: string;
  title: string;
  children: React.ReactNode;
}

export const PipelineColumn: React.FC<PipelineColumnProps> = ({ id, title, children }) => {
  const { setNodeRef, isOver } = useDroppable({
    id: `col-${id}`, // Beri prefix 'col-' untuk membedakan drop-zone kolom
    data: {
      type: 'COLUMN',
      stage: id
    }
  });

  const style = {
    // Beri highlight visual jika ada card yang di-drag di atas kolom ini
    backgroundColor: isOver ? '#E2E8F0' : '#EDF2F7',
    transition: 'background-color 0.2s ease',
  };

  return (
    <div ref={setNodeRef} style={style} className="pipeline-column">
      <h3 className="column-title">{title}</h3>
      <div className="column-content">
        {children}
      </div>
    </div>
  );
};