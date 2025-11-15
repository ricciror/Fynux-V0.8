// File: apps/api-main/src/routes/analytics.routes.ts
// (VERSI BERSIH - TANPA TAG CITE)

import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
// Impor kedua fungsi
import { getAnalytics, incrementLeadCapture } from '../controllers/analytics.controller';

const router = Router();

// Lindungi rute ini, hanya user yang login boleh lihat
router.use(authMiddleware);

// GET /api/analytics
// (Mengambil data ringkasan & grafik)
router.get('/', getAnalytics);

// POST /api/analytics/whatsapp/increment-lead
// (Untuk dipanggil oleh AI setelah 'createContact')
router.post('/whatsapp/increment-lead', incrementLeadCapture);

export default router;