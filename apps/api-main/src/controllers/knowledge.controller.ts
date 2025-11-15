// src/controllers/knowledge.controller.ts
import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { prisma } from '../db';
import { Prisma } from '@prisma/client';
import axios from 'axios'; 

// URL Server Python kita
const PYTHON_AI_API_URL = 'http://127.0.0.1:5002';

// Helper function (Tidak berubah)
const getBusinessIdFromUserId = async (userId: number) => {
  const business = await prisma.business.findUnique({
    where: { ownerUserId: userId },
    select: { id: true },
  });
  return business?.id;
};

// ===============================================
// === 1. CREATE (DENGAN SINKRONISASI AI) ===
// ===============================================
export const createKnowledge = async (req: AuthRequest, res: Response) => {
  const { contentKey, contentValue, type } = req.body;
  const userId = req.user!.userId!;

  try {
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) {
      return res.status(404).json({ message: 'Bisnis tidak ditemukan' });
    }

    // --- Langkah 1: Simpan ke Database MySQL (Prisma) ---
    const newItem = await prisma.knowledgeBase.create({
      data: {
        contentKey,
        contentValue,
        type: type || 'FAQ',
        businessId: businessId,
      },
    });

    // --- Langkah 2: Sinkronkan ke Database AI (Python/Chroma) ---
    try {
      // ID dari Prisma adalah 'number', kita konversi ke string
      const docId = newItem.id.toString(); 
      const docText = `Pertanyaan: ${newItem.contentKey}. Jawaban: ${newItem.contentValue}`;

      console.log(`[Node.js] Sinkronisasi AI: Mengirim data ID ${docId} ke Python...`);
      
      await axios.post(`${PYTHON_AI_API_URL}/ingest`, {
        id: docId, // Kirim sebagai string
        text: docText,
      });

      console.log(`[Node.js] Sinkronisasi AI: Sukses untuk ID ${docId}`);

    } catch (aiError) {
      // ===============================================
      // === PERBAIKAN KRITIS ADA DI SINI ===
      // ===============================================
      let errorMessage = 'Error sinkronisasi AI tidak diketahui';
      if (aiError instanceof Error) {
        errorMessage = aiError.message;
      } else if (axios.isAxiosError(aiError)) {
         errorMessage = aiError.response?.data?.detail || aiError.message;
      }
      console.error('[Node.js] SINKRONISASI AI GAGAL:', errorMessage);
      
      // --- KIRIM ERROR KE FRONTEND ---
      // Kita kembalikan error 502 (Bad Gateway) karena kita gagal bicara
      // dengan server AI (Python) di belakang.
      return res.status(502).json({ 
        message: `Data berhasil disimpan ke MySQL, TAPI GAGAL sinkronisasi ke AI.`,
        error: errorMessage
      });
      // ===============================================
    }

    // --- Langkah 3: Kembalikan respons sukses ke Frontend (HANYA JIKA AI SUKSES) ---
    res.status(201).json(newItem);

  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      // Handle error unik (jika ada)
      return res.status(409).json({ message: 'Data duplikat terdeteksi.', error: error.message });
    }
    res.status(500).json({ message: 'Server error', error });
  }
};

// 2. READ (Tidak berubah)
export const getKnowledge = async (req: AuthRequest, res: Response) => {
  // ... (kode tidak berubah) ...
  const userId = req.user!.userId!;
  try {
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) {
      return res.json([]);
    }
    const items = await prisma.knowledgeBase.findMany({
      where: { businessId: businessId },
      orderBy: { id: 'desc' },
    });
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error });
  }
};

// ===============================================
// === 3. DELETE (DENGAN SINKRONISASI AI) ===
// ===============================================
export const deleteKnowledge = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId!;
  const { id } = req.params; // id di sini adalah string

  try {
    const businessId = await getBusinessIdFromUserId(userId);
    
    const item = await prisma.knowledgeBase.findUnique({
      where: { id: Number(id) }, // Konversi ke number untuk Prisma
    });

    if (!item || item.businessId !== businessId) {
      return res.status(403).json({ message: 'Akses ditolak' });
    }

    // --- Langkah 1: Hapus dari Database MySQL (Prisma) ---
    await prisma.knowledgeBase.delete({
      where: { id: Number(id) }, // Konversi ke number untuk Prisma
    });

    // --- Langkah 2: Sinkronkan Hapus ke Database AI (Python) ---
    try {
      console.log(`[Node.js] Sinkronisasi Hapus AI: Menghapus ID ${id} dari Python...`);
      
      // Kirim 'id' sebagai string, sama seperti saat 'create'
      await axios.post(`${PYTHON_AI_API_URL}/delete`, {
        id: id, 
      });

      console.log(`[Node.js] Sinkronisasi Hapus AI: Sukses untuk ID ${id}`);

    } catch (aiError) {
      // ===============================================
      // === PERBAIKAN KRITIS ADA DI SINI ===
      // ===============================================
      let errorMessage = 'Error sinkronisasi hapus AI tidak diketahui';
      if (aiError instanceof Error) {
        errorMessage = aiError.message;
      } else if (axios.isAxiosError(aiError)) {
        if (aiError.response?.status === 404) {
          errorMessage = `ID ${id} tidak ditemukan di vector store (ini wajar).`;
        } else {
          errorMessage = aiError.response?.data?.detail || aiError.message;
        }
      }
      console.error('[Node.js] SINKRONISASI HAPUS AI GAGAL:', errorMessage);

      // JANGAN hentikan proses jika ini 'wajar' (404),
      // TAPI kirim error jika itu error server lain
      if (!errorMessage.includes("wajar")) {
         return res.status(502).json({ 
          message: `Data berhasil dihapus dari MySQL, TAPI GAGAL sinkronisasi hapus ke AI.`,
          error: errorMessage
        });
      }
      // ===============================================
    }

    // --- Langkah 3: Kembalikan respons sukses ke Frontend ---
    res.json({ message: 'Item berhasil dihapus' });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error });
  }
};