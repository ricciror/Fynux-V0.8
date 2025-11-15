// File: apps/api-main/src/middleware/rateLimit.middleware.ts
// (VERSI PERBAIKAN 5 - Menggunakan nama validasi yang benar)

import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import { redisClient } from '../utils/redisClient'; 
import { Request, Response, NextFunction } from 'express';

// Fungsi ini SUDAH BENAR (tidak menggunakan req.ip)
const getBusinessIdentifier = (req: Request): string => {
  try {
    const phoneNumberId = req.body?.entry?.[0]?.changes?.[0]?.value?.metadata?.phone_number_id;
    
    if (phoneNumberId) {
      return phoneNumberId; 
    }
  } catch (e) {
    // Abaikan
  }
  return 'invalid_webhook_request_bucket'; 
};

// Buat Rate Limiter untuk Webhook WhatsApp
export const whatsappRateLimiter = rateLimit({
  store: new RedisStore({
    // @ts-ignore 
    sendCommand: (...args: string[]) => redisClient.sendCommand(args),
  }),
  
  windowMs: 60 * 1000, 
  max: 30, 
  keyGenerator: getBusinessIdentifier, 
  
  handler: (req, res, next, options) => {
    console.warn(`[RateLimit] Limit terlampaui untuk ID: ${getBusinessIdentifier(req)}`);
    res.status(200).send('OK (Rate Limited)');
  },

  // --- INI ADALAH PERBAIKANNYA ---
  // Kita menonaktifkan validasi IPV6 karena kita tahu
  // keyGenerator kita sudah aman dan tidak menggunakan req.ip.
  // Nama properti yang benar adalah 'keyGeneratorIpFallback'
  validate: {
    keyGeneratorIpFallback: false
  },
  // ---------------------------------
});