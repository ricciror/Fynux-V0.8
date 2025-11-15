// apps/web-dashboard/src/pages/CrmPipelinePage.tsx
import React, { useState, useEffect } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay, // <-- 1. Impor DragOverlay
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import apiClient from '../api/apiClient';
import { PipelineColumn } from '../components/PipelineColumn';
import { ContactCard } from '../components/ContactCard';
import './CrmPipelinePage.css';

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

// Definisikan kolom pipeline
const pipelineColumns: { id: PipelineStage; title: string }[] = [
  { id: PipelineStage.NEW, title: 'Baru (New)' },
  { id: PipelineStage.FOLLOW_UP, title: 'Follow Up' },
  { id: PipelineStage.NEGOTIATING, title: 'Negosiasi' },
  { id: PipelineStage.WON, title: 'Won' },
  { id: PipelineStage.LOST, title: 'Lost' },
];

export const CrmPipelinePage: React.FC = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [columnTasks, setColumnTasks] = useState<Record<PipelineStage, Contact[]>>({
    NEW: [],
    FOLLOW_UP: [],
    NEGOTIATING: [],
    WON: [],
    LOST: [],
  });

  const [activeOriginalColumn, setActiveOriginalColumn] = useState<PipelineStage | null>(null);
  const [activeContact, setActiveContact] = useState<Contact | null>(null); // <-- 2. State untuk kartu aktif

  // (useEffect tidak berubah)
  useEffect(() => {
    const fetchContacts = async () => {
      try {
        setLoading(true);
        const response = await apiClient.get<Contact[]>('/crm/contacts');
        setContacts(response.data);
        const tasksByColumn: Record<PipelineStage, Contact[]> = {
          NEW: [], FOLLOW_UP: [], NEGOTIATING: [], WON: [], LOST: [],
        };
        response.data.forEach((contact) => {
          if (tasksByColumn[contact.stage]) {
            tasksByColumn[contact.stage].push(contact);
          }
        });
        setColumnTasks(tasksByColumn);
        setError(null);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Gagal mengambil data kontak');
      } finally {
        setLoading(false);
      }
    };
    fetchContacts();
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const findColumn = (id: UniqueIdentifier) => {
    return Object.keys(columnTasks).find((key) =>
      columnTasks[key as PipelineStage].some((item) => item.id === id)
    ) as PipelineStage | undefined;
  };

  // 3. Modifikasi handleDragStart
  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const column = findColumn(active.id);
    if (column) {
      setActiveOriginalColumn(column);
      // Simpan data kontak yang di-drag ke state
      const contact = columnTasks[column].find(c => c.id === active.id); // <--
      if (contact) { // <--
        setActiveContact(contact); // <--
      } // <--
    }
  };

  // (handleDragOver tetap kosong)
  const handleDragOver = (event: DragOverEvent) => {
    // KOSONGKAN.
  };

  // 4. Modifikasi handleDragEnd
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    
    // Reset state kartu aktif
    setActiveOriginalColumn(null); // <--
    setActiveContact(null); // <--

    const originalColumn = activeOriginalColumn;
    
    if (!over) return; 

    const targetColumn = (over.id.toString().startsWith('col-')
      ? over.id.toString().replace('col-', '')
      : findColumn(over.id)) as PipelineStage;

    if (!originalColumn || !targetColumn) {
      return; 
    }

    const contactId = active.id.toString();
    
    if (originalColumn === targetColumn) {
      if (active.id === over.id) return; 

      setColumnTasks((prev) => {
        const items = prev[originalColumn];
        const activeIndex = items.findIndex(item => item.id === active.id);
        const overIndex = items.findIndex(item => item.id === over.id);
        
        if (activeIndex !== -1 && overIndex !== -1) {
           prev[originalColumn] = arrayMove(items, activeIndex, overIndex);
           return { ...prev };
        }
        return prev;
      });
      return;
    }

    console.log(`[DRAG END] Pindah ${contactId} dari ${originalColumn} ke ${targetColumn}`);
    
    const newStage = targetColumn;
    
    let movedContact: Contact | undefined;
    setColumnTasks((prev) => {
      const newTasks = { ...prev };
      const sourceItems = [...newTasks[originalColumn]];
      const destItems = [...newTasks[targetColumn]];
      
      const activeIndex = sourceItems.findIndex((item) => item.id === contactId);
      if (activeIndex === -1) {
        return prev; 
      }

      [movedContact] = sourceItems.splice(activeIndex, 1);
      if(movedContact) {
        movedContact.stage = newStage; 
        
        const overIndex = destItems.findIndex(item => item.id === over.id);
        if (overIndex !== -1) {
          destItems.splice(overIndex, 0, movedContact);
        } else {
          destItems.push(movedContact);
        }
      }

      newTasks[originalColumn] = sourceItems;
      newTasks[targetColumn] = destItems;
      return newTasks;
    });

    try {
      console.log(`[API CALL] Mengirim PATCH /crm/contacts/${contactId}/stage ...`);
      await apiClient.patch(`/crm/contacts/${contactId}/stage`, {
        stage: newStage,
      });
      console.log("[API CALL] Sukses.");
      setError(null);
    } catch (err: any) {
      console.error("[API CALL] Gagal:", err);
      setError('Gagal mengupdate stage. Mengembalikan ke posisi semula.');
      
      setColumnTasks((prev) => {
         const newTasks = { ...prev };
         const sourceItems = [...newTasks[originalColumn]];
         const destItems = [...newTasks[targetColumn]];
         
         if(movedContact) {
           const activeIndex = destItems.findIndex(item => item.id === contactId);
           if (activeIndex > -1) {
             [movedContact] = destItems.splice(activeIndex, 1);
             movedContact.stage = originalColumn;
             sourceItems.push(movedContact);
           }
         }
         
         newTasks[originalColumn] = sourceItems;
         newTasks[targetColumn] = destItems;
         return newTasks;
      });
    }
  };

  if (loading) {
    return <div className="pipeline-loading">Memuat pipeline...</div>;
  }

  return (
    <div className="pipeline-page">
      <div className="pipeline-header">
        <h2>CRM Pipeline</h2>
        {error && <div className="pipeline-error">{error}</div>}
      </div>
      
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragOver={handleDragOver} 
      >
        <div className="pipeline-board">
          {pipelineColumns.map((col) => (
            <PipelineColumn key={col.id} id={col.id} title={col.title}>
              <SortableContext
                items={columnTasks[col.id].map((c) => c.id)}
                strategy={verticalListSortingStrategy}
              >
                {columnTasks[col.id].length > 0 ? (
                  columnTasks[col.id].map((contact) => (
                    <ContactCard key={contact.id} contact={contact} />
                  ))
                ) : (
                  <div className="contact-card-empty">
                    Tidak ada kontak di stage ini.
                  </div>
                )}
              </SortableContext>
            </PipelineColumn>
          ))}
        </div>
        
        {/* 5. Tambahkan DragOverlay di sini */}
        <DragOverlay>
          {activeContact ? (
            <ContactCard contact={activeContact} />
          ) : null}
        </DragOverlay>

      </DndContext>
    </div>
  );
};