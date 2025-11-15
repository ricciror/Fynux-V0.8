// File: apps/api-main/src/controllers/webhook.controller.ts
// (VERSI BARU - Menggunakan Queue Asinkron)

import { Request, Response } from 'express';
// --- 1. IMPORT QUEUE KITA ---
import { whatsappQueue } from '../utils/queue';

// Token Verifikasi Anda (tidak berubah)
const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || "TOKEN_RAHASIA_FYNUX_ANDA";

// 1. FUNGSI VERIFIKASI WEBHOOK (GET)
// (Fungsi ini tidak berubah sama sekali)
export const verifyWebhook = (req: Request, res: Response) => {
  console.log("[Node.js] Menerima request verifikasi webhook WhatsApp...");
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      console.log("[Node.js] Verifikasi Webhook SUKSES. Mengirim challenge token...");
      res.status(200).send(challenge);
    } else {
      console.warn("[Node.js] Verifikasi Webhook GAGAL. Token tidak cocok.");
      res.sendStatus(403);
    }
  } else {
    console.warn("[Node.js] Verifikasi Webhook GAGAL. Parameter 'mode' atau 'token' hilang.");
    res.sendStatus(400);
  }
};

// 2. FUNGSI PENANGANAN EVENT PESAN (POST)
// (Fungsi ini DIMODIFIKASI TOTAL)
export const handleWebhookEvent = async (req: Request, res: Response) => {
  const body = req.body;

  // Cek apakah ini event pesan WhatsApp yang valid
  if (body.object === 'whatsapp_business_account' && body.entry?.[0]?.changes?.[0]?.value?.messages?.[0]) {
    
    // --- LANGKAH 1: KIRIM BALASAN INSTAN KE META ---
    // Meta butuh respons cepat. Kita kirim 200 OK sekarang juga. 
    res.status(200).send('EVENT_RECEIVED');
    
    // --- LANGKAH 2: PROSES DI LATAR BELAKANG ---
    try {
      // Ambil data penting dari payload
      const value = body.entry[0].changes[0].value;
      const phoneNumberId = value.metadata.phone_number_id; // ID Nomor WA Klien
      const message = value.messages[0]; // Objek pesan lengkap

      // Hanya proses pesan teks untuk saat ini
      if (message.type === 'text') {
        
        // --- LANGKAH 3: TAMBAHKAN PEKERJAAN KE QUEUE ---
        // Kita kirim data yang relevan ke worker kita 
        await whatsappQueue.add({
          phoneNumberId: phoneNumberId, // Untuk identifikasi bisnis
          message: message, // Objek pesan (berisi 'from' dan 'text.body')
        });

        console.log(`[Webhook] Pesan dari ${message.from} (untuk ${phoneNumberId}) ditambahkan ke queue.`);
      }
      
    } catch (error) {
      // Jika penambahan ke queue gagal, catat errornya.
      // Kita tidak bisa mengirim 500 lagi karena respons 200 sudah dikirim.
      console.error("[Webhook] Gagal menambahkan pekerjaan ke queue:", error);
    }
    
  } else {
    // Jika ini bukan event yang kita kenali (misal: 'status read'), abaikan
    console.log("[Webhook] Menerima event non-pesan, diabaikan.");
    res.sendStatus(200); // Tetap kirim 200 OK
  }
};