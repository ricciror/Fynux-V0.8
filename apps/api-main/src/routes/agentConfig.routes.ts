// File: apps/api-main/src/routes/agentConfig.routes.ts
import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import {
  getAgentConfig,
  createOrUpdateAgentConfig,
} from '../controllers/agentConfig.controller';

const router = Router();

// Semua rute ini harus dilindungi, hanya pemilik bisnis yang boleh akses
router.use(authMiddleware);

// GET /api/agent-config
// (Untuk mengambil data konfigurasi saat ini)
router.get('/', getAgentConfig);

// POST /api/agent-config
// (Untuk menyimpan atau memperbarui konfigurasi)
router.post('/', createOrUpdateAgentConfig);

export default router;