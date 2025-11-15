// File: apps/api-main/src/controllers/agentConfig.controller.ts
import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { prisma } from '../db';
import { encrypt, decrypt } from '../utils/encryption'; // Impor utilitas enkripsi kita

// Helper untuk mendapatkan businessId dan ownerUserId
const getBusinessInfo = async (userId: number) => {
  const business = await prisma.business.findUnique({
    where: { ownerUserId: userId },
    select: { id: true, ownerUserId: true },
  });
  return business;
};

// 1. GET Agent Configuration
// Mengambil konfigurasi yang ada untuk ditampilkan di form
export const getAgentConfig = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId!;

  try {
    const businessInfo = await getBusinessInfo(userId);
    if (!businessInfo) {
      return res.status(404).json({ message: 'Bisnis tidak ditemukan' });
    }

    const config = await prisma.agentConfig.findUnique({
      where: { businessId: businessInfo.id },
    });

    if (!config) {
      return res.status(404).json({ message: 'Konfigurasi Agen belum diatur.' });
    }

    // PENTING: Jangan kirim token terenkripsi ke frontend
    // Kita hanya kirim ID nomor WA-nya
    res.json({
      whatsappPhoneNumberId: config.whatsappPhoneNumberId,
      // Kita juga bisa tambahkan status "Terkonfigurasi: Ya"
      isConfigured: true,
    });

  } catch (error) {
    console.error("Error mengambil AgentConfig:", error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 2. CREATE or UPDATE Agent Configuration
// Menyimpan konfigurasi baru atau memperbaruinya
export const createOrUpdateAgentConfig = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId!;
  const { whatsappPhoneNumberId, whatsappToken } = req.body;

  if (!whatsappPhoneNumberId || !whatsappToken) {
    return res.status(400).json({ message: 'ID Nomor WA dan Token WA wajib diisi.' });
  }

  try {
    const businessInfo = await getBusinessInfo(userId);
    if (!businessInfo) {
      return res.status(404).json({ message: 'Bisnis tidak ditemukan' });
    }

    // --- ENKRIPSI TOKEN ---
    // Panggil fungsi 'encrypt' dari utils
    const encryptedToken = encrypt(whatsappToken);

    const configData = {
      whatsappPhoneNumberId,
      whatsappToken: encryptedToken, // Simpan token yang sudah dienkripsi
      businessId: businessInfo.id,
      ownerUserId: businessInfo.ownerUserId,
    };

    // Gunakan 'upsert':
    // - Jika ada, 'update'
    // - Jika tidak ada, 'create'
    const config = await prisma.agentConfig.upsert({
      where: { businessId: businessInfo.id }, // Cari berdasarkan ID bisnis
      update: configData,  // Data untuk diperbarui
      create: configData,  // Data untuk dibuat
    });

    res.status(201).json({
      message: 'Konfigurasi Agen WhatsApp berhasil disimpan!',
      whatsappPhoneNumberId: config.whatsappPhoneNumberId,
    });

  } catch (error) {
    console.error("Error menyimpan AgentConfig:", error);
    res.status(500).json({ message: 'Internal server error' });
  }
};