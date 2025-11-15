// src/routes/crm.routes.ts
import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import {
  createContact,
  getAllContacts,
  getContactById,
  updateContact,
  deleteContact,
  searchContacts,
  updateContactStage // <-- 1. IMPOR FUNGSI BARU
} from '../controllers/crm.controller';

const router = Router();

// Semua rute CRM diproteksi
router.use(authMiddleware);

// --- Rute Search (PENTING: SEBELUM /:id) ---
// Rute ini akan menangani: GET /api/crm/contacts/search?q=Budi
router.get('/contacts/search', searchContacts);

// Definisikan rute CRUD untuk Kontak (Tidak berubah)
router.post('/contacts', createContact);        // POST /api/crm/contacts
router.get('/contacts', getAllContacts);        // GET /api/crm/contacts
router.get('/contacts/:id', getContactById);   // GET /api/crm/contacts/{uuid}
router.put('/contacts/:id', updateContact);    // PUT /api/crm/contacts/{uuid}
router.delete('/contacts/:id', deleteContact); // DELETE /api/crm/contacts/{uuid}

// --- 2. RUTE BARU KANBAN ---
// PATCH /api/crm/contacts/{uuid}/stage
router.patch('/contacts/:id/stage', updateContactStage);

export default router;