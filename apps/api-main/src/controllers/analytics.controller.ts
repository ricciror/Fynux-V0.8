// File: apps/api-main/src/controllers/analytics.controller.ts
import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { prisma } from '../db';
import { Prisma } from '@prisma/client';

// Helper untuk mendapatkan businessId (sama seperti di controller lain)
const getBusinessIdFromUserId = async (userId: number) => {
  const business = await prisma.business.findUnique({
    where: { ownerUserId: userId },
    select: { id: true },
  });
  return business?.id;
};

// Fungsi untuk mendapatkan data analitik
export const getAnalytics = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId!;

  try {
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) {
      return res.status(404).json({ message: 'Bisnis tidak ditemukan' });
    }

    // 1. Tentukan rentang tanggal (misal: 7 hari terakhir)
    const today = new Date();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(today.getDate() - 7);

    // 2. Ambil data harian dari database
    const dailyData = await prisma.whatsAppAnalytics.findMany({
      where: {
        businessId: businessId,
        date: {
          gte: sevenDaysAgo, // >= 7 hari lalu
          lte: today,      // <= hari ini
        },
      },
      orderBy: {
        date: 'asc', // Urutkan dari yang terlama ke terbaru
      },
    });

    // 3. Hitung total ringkasan (Summary Cards)
    const totals = dailyData.reduce(
      (acc, day) => {
        acc.totalMessages += day.totalMessages;
        acc.aiResponses += day.aiResponses;
        acc.leadsCaptured += day.leadsCaptured;
        return acc;
      },
      { totalMessages: 0, aiResponses: 0, leadsCaptured: 0 }
    );

    // 4. Format data untuk grafik (Chart Data)
    const chartData = dailyData.map(day => ({
      // Format tanggal menjadi "DD/MM" (misal: "08/11")
      name: new Date(day.date).toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit' }),
      "Total Pesan": day.totalMessages,
      "Balasan AI": day.aiResponses,
      "Leads Baru": day.leadsCaptured,
    }));

    // 5. Kirim respons gabungan ke frontend
    res.json({
      summary: totals,  // Untuk kartu ringkasan
      chartData: chartData, // Untuk grafik
    });

  } catch (error) {
    console.error("Error mengambil Analytics:", error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const incrementLeadCapture = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId!; // AI akan menggunakan JWT sementara

  try {
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) {
      return res.status(404).json({ message: 'Bisnis tidak ditemukan' });
    }

    // Tentukan hari ini (UTC)
    const today = new Date().toISOString().split('T')[0] + 'T00:00:00.000Z';

    // Gunakan 'upsert' untuk menambah atau membuat data analitik hari ini
    await prisma.whatsAppAnalytics.upsert({
      where: {
        businessId_date: {
          businessId: businessId,
          date: new Date(today),
        },
      },
      update: {
        leadsCaptured: { increment: 1 }, // Tambah 1
      },
      create: {
        businessId: businessId,
        date: new Date(today),
        leadsCaptured: 1, // Catat 1 untuk hari ini
        totalMessages: 0, // Biarkan 0, worker yang menangani ini
        aiResponses: 0,
      },
    });

    console.log(`[Analytics] Berhasil mencatat +1 lead untuk businessId: ${businessId}`);
    res.status(200).json({ status: 'success', leadsCaptured: 1 });

  } catch (error) {
    console.error("Error incrementing lead capture:", error);
    res.status(500).json({ message: 'Internal server error' });
  }
};