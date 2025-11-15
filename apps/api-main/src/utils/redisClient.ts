// File: apps/api-main/src/utils/redisClient.ts
import { createClient } from 'redis';

// Konfigurasi koneksi Redis Anda
// (Ambil dari .env jika perlu, tapi localhost:6379 adalah default)
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

export const redisClient = createClient({
  url: REDIS_URL,
});

redisClient.on('error', (err) => {
  console.error('[Node.js] Gagal terhubung ke Redis:', err);
});

redisClient.on('connect', () => {
  console.log('[Node.js] Terhubung ke server Redis.');
});

// Mulai koneksi
// Kita bungkus dalam IIFE (Immediately Invoked Function Expression)
// agar koneksi dimulai saat aplikasi di-load
(async () => {
  if (process.env.NODE_ENV !== 'test') { // Jangan auto-connect saat testing
    await redisClient.connect();
  }
})();