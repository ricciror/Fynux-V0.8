// File: apps/api-main/src/routes/chatbot.routes.ts
// (VERSI AKHIR - Menggunakan Endpoint Stream Baru untuk React)

import { Router, Response } from 'express'; 
import { authMiddleware, AuthRequest } from '../middleware/auth.middleware';
import axios from 'axios';
import { prisma } from '../db';
import { PassThrough } from 'stream'; // Kembalikan PassThrough

const router = Router();

const PYTHON_AI_API_URL = 'http://127.0.0.1:5002';

// Helper (Tidak berubah)
const getBusinessIdFromUserId = async (userId: number) => {
  const business = await prisma.business.findUnique({ where: { ownerUserId: userId }, select: { id: true } });
  return business?.id;
};

router.use(authMiddleware);

// GET /history (Tidak berubah)
router.get('/history', async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user!.userId!;
        const businessId = await getBusinessIdFromUserId(userId);
        if (!businessId) return res.status(404).json({ message: 'Bisnis tidak ditemukan' });
        const messages = await prisma.chatMessage.findMany({ where: { businessId: businessId }, orderBy: { createdAt: 'asc' } });
        const formattedMessages = messages.map(msg => ({ sender: msg.sender.toLowerCase(), text: msg.text }));
        res.json(formattedMessages);
    } catch (error) {
        let errorMessage = 'Terjadi error'; if (error instanceof Error) {errorMessage = error.message;} console.error('[Node.js] Error /history:', errorMessage); res.status(500).json({ message: 'Gagal ambil history' });
    }
});

// === MODIFIKASI ENDPOINT /QUERY (UNTUK CHATBOX REACT) ===
router.post('/query', async (req: AuthRequest, res: Response) => {
  try {
    const { query, context } = req.body; // Ambil query (dan konteks jika ada)
    const userId = req.user!.userId!;
    const authHeader = req.headers.authorization;
    const token = authHeader?.split(' ')[1]; 

    if (!query) { return res.status(400).json({ status: 'error', message: 'Query kosong.' }); }
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) { return res.status(404).json({ message: 'Bisnis tidak ditemukan' }); }

    // Simpan pesan user (Tidak berubah)
    await prisma.chatMessage.create({ data: { businessId: businessId, sender: 'USER', text: query } });

    console.log(`[Node.js] Meneruskan query STREAM: "${query}" ke Python...`);
    
    // 2. PANGGIL ENDPOINT STREAMING BARU
    const pythonResponse = await axios.post(
      `${PYTHON_AI_API_URL}/process-chat-stream`, // <-- PANGGIL ENDPOINT BARU
      {
        query: query,
        token: token,
        context: context || {} // Kirim konteks (jika chatbox mendukungnya)
      },
      { responseType: 'stream' } // Harapkan balasan stream
    );

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');

    // 3. Logika Stream Capture & Pipe (Tidak berubah)
    const captureStream = new PassThrough(); 
    let aiFullText = '';
    captureStream.on('data', (chunk) => { aiFullText += chunk.toString(); });
    captureStream.on('end', async () => {
        try {
            console.log("[Node.js] Stream selesai. Menyimpan AI response...");
            await prisma.chatMessage.create({ data: { businessId: businessId, sender: 'AI', text: aiFullText.trim() } });
            console.log("[Node.js] AI response disimpan.");
        } catch (dbError) { console.error("[Node.js] Gagal simpan AI response:", dbError); }
    });
    
    // Kirim stream kembali ke React Chatbox
    pythonResponse.data.pipe(res);
    pythonResponse.data.pipe(captureStream);

  } catch (error) {
    let errorMessage = 'Error tidak diketahui'; if (error instanceof Error) {errorMessage = error.message;}
    if (axios.isAxiosError(error)) { console.error('[Node.js] Axios Error /query stream:', error.message);
    } else { console.error('[Node.js] Non-Axios Error /query stream:', errorMessage); }
    if (!res.headersSent) { res.status(500).json({ status: 'error', message: 'Internal server error Node.js' }); }
  }
});

// --- TAMBAHKAN ENDPOINT BARU INI ---
// Endpoint /internal-query (Untuk WA Worker JSON)
router.post('/internal-query', async (req: AuthRequest, res: Response) => {
  try {
    const { query, context } = req.body;
    const token = req.headers.authorization?.split(' ')[1];

    if (!query) { return res.status(400).json({ message: 'Query wajib diisi.' }); }
    if (!token) { return res.status(401).json({ message: 'Token tidak ada.' }); }

    console.log(`[Node.js] Meneruskan query JSON: "${query}" ke Python...`);
    
    // Panggil endpoint JSON
    const pythonResponse = await axios.post(
      `${PYTHON_AI_API_URL}/process-chat`, // Panggil endpoint JSON
      {
        query: query,
        token: token,
        context: context || {} 
      }
    );
    
    // Kembalikan respons JSON
    res.json(pythonResponse.data);

  } catch (error: any) {
    console.error('[Node.js] Error /internal-query JSON:', error.response?.data || error.message);
    res.status(503).json({ message: 'Gagal terhubung ke AI (Internal)' });
  }
});


router.get('/', (req: AuthRequest, res: Response) => {
    res.json({ message: "Chatbot routes endpoint" });
});

export default router;