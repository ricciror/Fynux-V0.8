// src/controllers/auth.controller.ts
import { Request, Response } from 'express';
import { prisma } from '../db';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { Prisma } from '@prisma/client'; // <-- GANTI MENJADI INI

// 1. Fungsi Registrasi
export const register = async (req: Request, res: Response) => {
  const { email, password, name } = req.body;

  try {
    // Cek dulu jika email sudah dipakai
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'Email sudah terdaftar' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    
    // Buat User baru dan Bisnis baru untuk user tsb
    // Kita gunakan $transaction agar jika salah satu gagal, semua dibatalkan
const newUser = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          role: 'CLIENT', // Default role adalah CLIENT
        },
      });

      // Langsung buatkan "Business" untuk user ini
      await tx.business.create({
        data: {
          name: name, // Ambil 'name' dari req.body
          ownerUserId: user.id,
        },
      });

      return user;
    });

    res.status(201).json({ message: 'User berhasil dibuat', userId: newUser.id });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error });
  }
};

// 2. Fungsi Login
export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  try {
    // 1. Cari user berdasarkan email
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(400).json({ message: 'Email atau password salah' });
    }

    // 2. Bandingkan password
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Email atau password salah' });
    }

    // 3. Buat JSON Web Token (JWT)
    // Kita akan butuh 'JWT_SECRET' di file .env
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET as string,
      { expiresIn: '1d' } // Token berlaku 1 hari
    );
    
    // Kirim token ke client
    res.json({
      message: 'Login berhasil',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error });
  }
};