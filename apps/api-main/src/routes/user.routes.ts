// src/routes/user.routes.ts
import { Router } from 'express';
import { getMe } from '../controllers/user.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// Rute ini SEKARANG DIPROTEKSI oleh authMiddleware
router.get('/me', authMiddleware, getMe); 

export default router; // <-- PASTIKAN BARIS INI ADA