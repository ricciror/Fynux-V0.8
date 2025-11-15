// File: apps/api-main/src/routes/webhook.routes.ts
import { Router } from 'express';
import { verifyWebhook, handleWebhookEvent } from '../controllers/webhook.controller';
// --- 1. IMPORT RATE LIMITER ---
import { whatsappRateLimiter } from '../middleware/rateLimit.middleware';

const router = Router();

// Rute untuk Meta memverifikasi webhook Anda (Tidak perlu rate limit)
router.get('/whatsapp', verifyWebhook);

// Rute untuk Meta mengirim event (pesan masuk)
// --- 2. TERAPKAN MIDDLEWARE DI SINI ---
router.post('/whatsapp', whatsappRateLimiter, handleWebhookEvent);

export default router;