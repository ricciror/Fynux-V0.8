// apps/web-dashboard/src/components/ContactCard.tsx
import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// (Definisi tipe data lokal Anda)
export enum PipelineStage {
  NEW = 'NEW',
  FOLLOW_UP = 'FOLLOW_UP',
  NEGOTIATING = 'NEGOTIATING',
  WON = 'WON',
  LOST = 'LOST',
}
export interface Contact {
  id: string;
  name: string;
  phone: string;
  email?: string;
  stage: PipelineStage;
}

interface ContactCardProps {
  contact: Contact;
}

export const ContactCard: React.FC<ContactCardProps> = ({ contact }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging, // <-- Variabel ini akan kita gunakan
  } = useSortable({
    id: contact.id,
    data: {
      type: 'CONTACT',
      contact,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    
    // === PERUBAHAN UTAMA DI SINI ===
    // 'opacity' diganti dengan 'visibility'
    // Saat di-drag, kartu ASLI akan sembunyi.
    visibility: isDragging ? 'hidden' : 'visible', 
    // ================================
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="contact-card"
    >
      <h4>{contact.name}</h4>
      {contact.phone && <p>{contact.phone}</p>}
      {contact.email && <p>{contact.email}</p>}
    </div>
  );
};