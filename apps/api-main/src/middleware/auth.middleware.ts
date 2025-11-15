// src/middleware/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import * as jwt from 'jsonwebtoken';

// Tipe AuthRequest Anda (tidak berubah)
export interface AuthRequest extends Request {
  user?: { userId: number; role: string };
}

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
  // === LOGGING DITAMBAHKAN DI SINI ===
  console.log('--- authMiddleware START ---'); // Log 1: Awal middleware
  console.log(`authMiddleware: Menerima request untuk path: ${req.path}`); // Log Path

  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.log('authMiddleware: Token tidak ditemukan.'); // Log 2a: Tanpa token
    return res.status(401).json({ message: 'Akses ditolak: tidak ada token' });
  }

  try {
    console.log('authMiddleware: Memverifikasi token...'); // Log 3: Sebelum verifikasi
    // Pastikan JWT_SECRET ada di .env Anda
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        console.error('authMiddleware: FATAL ERROR - JWT_SECRET tidak terdefinisi di .env!');
        return res.status(500).json({ message: 'Kesalahan konfigurasi server' });
    }
    const decoded = jwt.verify(token, secret);
    console.log('authMiddleware: Token valid.'); // Log 4a: Verifikasi sukses

    // Simpan data user di 'req'
    req.user = decoded as { userId: number; role: string };
    console.log('authMiddleware: User data ditambahkan ke request:', req.user); // Log 4b: Data user

    console.log('authMiddleware: Memanggil next()...'); // Log 5: Sebelum next()
    next(); // Lanjutkan ke controller
    console.log('--- authMiddleware END (setelah next()) ---'); // Log 6: Setelah next()

  } catch (error: any) { // Tangkap error dengan tipe 'any'
    console.error('authMiddleware: Token tidak valid atau error saat verifikasi:', error.message); // Log 2b: Error token
    return res.status(401).json({ message: 'Token tidak valid' }); // Kembalikan status 401
  }
};

// Pastikan tidak ada karakter aneh seperti '}' ekstra di akhir file ini