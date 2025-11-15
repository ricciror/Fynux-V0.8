// File: apps/api-main/src/worker.ts
// (VERSI DENGAN CONVERSATION MEMORY + ANALYTICS)

import { prisma } from './db';
import { whatsappQueue } from './utils/queue';
import { decrypt } from './utils/encryption'; 
import jwt from 'jsonwebtoken';
import axios from 'axios';
import { Job } from 'bull';
import { Prisma } from '@prisma/client'; 

// --- KONFIGURASI ---
const JWT_SECRET = process.env.JWT_SECRET;
const API_MAIN_URL = process.env.API_MAIN_URL || "http://localhost:5001";
const META_API_VERSION = process.env.META_API_VERSION || "v19.0";
const CONVERSATION_EXPIRY_MINUTES = 30; 

// Interface untuk data pekerjaan (job)
interface WhatsAppJobData {
  phoneNumberId: string;
  message: {
    from: string; // Nomor HP Pelanggan
    text: {
      body: string; // Isi pesan
    };
    id: string; // ID Pesan WA
  };
}

// --- FUNGSI MENGIRIM BALASAN (Tidak Berubah) ---
async function sendWhatsAppMessage(
  customerPhone: string,
  messageText: string,
  metaToken: string,
  phoneNumberId: string
) {
  const url = `https://graph.facebook.com/${META_API_VERSION}/${phoneNumberId}/messages`;
  const payload = {
    messaging_product: "whatsapp",
    to: customerPhone,
    type: "text",
    text: { body: messageText },
  };

  try {
    console.log(`[Worker] Mengirim balasan ke ${customerPhone}: "${messageText}"`);
    await axios.post(url, payload, {
      headers: {
        'Authorization': `Bearer ${metaToken}`,
        'Content-Type': 'application/json',
      },
    });
    console.log(`[Worker] Berhasil mengirim balasan ke ${customerPhone}.`);
  } catch (error: any) {
    console.error(`[Worker] GAGAL mengirim balasan ke ${customerPhone}:`, error.response?.data || error.message);
    throw new Error(`Gagal mengirim pesan ke Meta API: ${error.response?.data?.detail}`);
  }
}

// --- FUNGSI MENGELOLA MEMORI PERCAKAPAN (Tidak Berubah) ---
async function getOrCreateConversation(businessId: number, customerPhone: string) {
  const now = new Date();
  const expiryTime = new Date(now.getTime() - CONVERSATION_EXPIRY_MINUTES * 60000);

  const existingConversation = await prisma.whatsAppConversation.findUnique({
    where: {
      businessId_customerPhone: {
        businessId: businessId,
        customerPhone: customerPhone,
      },
    },
  });

  if (existingConversation && existingConversation.lastMessageAt > expiryTime) {
    console.log(`[Worker] Melanjutkan percakapan ID: ${existingConversation.id}`);
    return existingConversation;
  }

  console.log(`[Worker] Membuat percakapan baru untuk: ${customerPhone}`);
  const newConversation = await prisma.whatsAppConversation.upsert({
    where: {
      businessId_customerPhone: {
        businessId: businessId,
        customerPhone: customerPhone,
      },
    },
    update: { 
      conversationData: Prisma.JsonNull, 
      lastMessageAt: now,
    },
    create: { 
      businessId: businessId,
      customerPhone: customerPhone,
      conversationData: Prisma.JsonNull, 
    },
  });

  return newConversation;
}


// --- FUNGSI UTAMA WORKER (DIPERBARUI) ---
const processWhatsAppJob = async (job: Job<WhatsAppJobData>) => {
  const { phoneNumberId, message } = job.data;
  const customerPhone = message.from;
  const customerMessage = message.text.body;

  console.log(`[Worker] Memproses pesan dari ${customerPhone} (untuk ${phoneNumberId})`);

  if (!JWT_SECRET) {
    throw new Error("[Worker] Gagal: JWT_SECRET tidak diatur di .env");
  }

  // --- 1. Lookup: AgentConfig ---
  const agentConfig = await prisma.agentConfig.findUnique({
    where: { whatsappPhoneNumberId: phoneNumberId },
  });

  if (!agentConfig) {
    throw new Error(`[Worker] Gagal: Tidak ada AgentConfig ditemukan untuk phoneNumberId: ${phoneNumberId}.`);
  }

  // --- 2. Decrypt: Token ---
  const decryptedToken = decrypt(agentConfig.whatsappToken);

  // --- 3. Check: Conversation State ---
  const conversation = await getOrCreateConversation(agentConfig.businessId, customerPhone);
  const conversationContext = conversation.conversationData || {}; 

  // --- 4. Generate: Temp JWT ---
  const tempJwtPayload = {
    userId: agentConfig.ownerUserId,
    role: 'CLIENT',
    businessId: agentConfig.businessId,
  };
  const tempJwtToken = jwt.sign(tempJwtPayload, JWT_SECRET, { expiresIn: '5m' });

  // --- 5. Call AI ---
  let aiResponseText: string;
  let newConversationContext: Prisma.JsonValue = Prisma.JsonNull;
  let didAiRespond = false; // Flag untuk analitik

  try {
    console.log(`[Worker] Memanggil AI dengan konteks...`);
    const aiResponse = await axios.post(
      `${API_MAIN_URL}/api/chatbot/internal-query`, 
      {
        query: customerMessage,
        context: conversationContext 
      },
      {
        headers: { 'Authorization': `Bearer ${tempJwtToken}` },
      }
    );
    
    aiResponseText = aiResponse.data.response || aiResponse.data.text;
    newConversationContext = aiResponse.data.newContext || Prisma.JsonNull;
    didAiRespond = true; // AI berhasil merespons
    
    if (!aiResponseText) {
       console.error("[Worker] Respons AI diterima tapi format tidak dikenal:", aiResponse.data);
       aiResponseText = "Maaf, AI sedang mengalami sedikit kebingungan. Coba lagi.";
       didAiRespond = false; // Respons AI tidak valid
    }

  } catch (aiError: any) {
    console.error(`[Worker] Gagal memanggil AI:`, aiError.response?.data || aiError.message);
    aiResponseText = "Maaf, AI sedang mengalami gangguan teknis. Silakan coba lagi nanti.";
    // didAiRespond tetap false
  }

  // --- 6. Send Reply ---
  await sendWhatsAppMessage(
    customerPhone,
    aiResponseText,
    decryptedToken,
    phoneNumberId
  );

  // --- 7. Update: Conversation State ---
  await prisma.whatsAppConversation.update({
    where: { id: conversation.id },
    data: {
      conversationData: newConversationContext, 
    },
  });

  // --- 8. Log: Analytics (DIIMPLEMENTASIKAN) ---
  //
  // Kita akan mencatat analitik bahkan jika AI gagal (agar totalMessages tetap akurat)
  try {
    const today = new Date().toISOString().split('T')[0] + 'T00:00:00.000Z'; // Format YYYY-MM-DDT00:00:00Z (UTC)
    
    await prisma.whatsAppAnalytics.upsert({
      where: {
        businessId_date: {
          businessId: agentConfig.businessId,
          date: new Date(today), // Gunakan objek Date
        },
      },
      update: {
        totalMessages: { increment: 1 }, // Selalu tambah 1 pesan
        aiResponses: { increment: didAiRespond ? 1 : 0 }, // Hanya tambah jika AI merespons
      },
      create: {
        businessId: agentConfig.businessId,
        date: new Date(today),
        totalMessages: 1,
        aiResponses: didAiRespond ? 1 : 0,
      },
    });
    console.log(`[Worker] Analitik untuk businessId: ${agentConfig.businessId} berhasil dicatat.`);
  } catch (analyticsError) {
    console.error(`[Worker] GAGAL mencatat analitik:`, analyticsError);
    // Kita tidak melempar error di sini, karena pesan sudah terkirim.
  }

  return { status: 'completed', response: aiResponseText };
};


// --- Mulai Worker (Tidak Berubah) ---
const startWorker = () => {
  console.log('[Worker] Worker Bull dimulai, menunggu pekerjaan...');
  const CONCURRENCY = 5; 

  whatsappQueue.process(CONCURRENCY, async (job: Job<WhatsAppJobData>) => {
    try {
      await processWhatsAppJob(job);
    } catch (error: any) {
      console.error(`[Worker] Pekerjaan ${job.id} GAGAL total:`, error.message);
      throw error;
    }
  });
};

if (require.main === module) {
  startWorker();
}