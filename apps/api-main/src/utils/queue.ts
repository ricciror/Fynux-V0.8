// File: apps/api-main/src/utils/queue.ts
import Queue from 'bull';

// Pastikan klien Redis Anda sudah berjalan
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

// 1. Buat queue untuk pesan WhatsApp
export const whatsappQueue = new Queue('whatsapp-messages', REDIS_URL, {
  limiter: {
    // Opsi rate limit Bull (berbeda dari express-rate-limit)
    max: 1000, // 1000 pekerjaan per 60 detik
    duration: 60000, 
  }
});

console.log('[Node.js] Antrian (Queue) Bull untuk WhatsApp berhasil diinisialisasi.');

// 2. (Opsional) Listener untuk memantau status queue
whatsappQueue.on('completed', (job) => {
  console.log(`[Queue] Pekerjaan ${job.id} (Pesan ke ${job.data.message?.from}) selesai.`);
});

whatsappQueue.on('failed', (job, err) => {
  console.error(`[Queue] Pekerjaan ${job.id} GAGAL:`, err.message);
});