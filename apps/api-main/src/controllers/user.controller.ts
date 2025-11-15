// src/controllers/user.controller.ts
import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { prisma } from '../db';

export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId; 

    // --- TAMBAHKAN BLOK INI ---
    if (!userId) {
      // Ini seharusnya tidak akan terjadi jika middleware auth berjalan
      // tapi ini membuat TypeScript senang dan lebih aman.
      return res.status(400).json({ message: 'User ID tidak ditemukan dari token' });
    }
    // --- SELESAI ---

    // Sekarang, di bawah sini, TypeScript tahu userId PASTI 'number'
    const user = await prisma.user.findUnique({
      where: { id: userId }, // <-- Error akan hilang
      select: { 
        id: true,
        email: true,
        role: true,
        business: { 
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    res.json(user); 
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};