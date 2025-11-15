// src/controllers/chatbot.controller.ts
import { Request, Response } from 'express';
import { prisma } from '../db';
import axios from 'axios';

// Ini adalah endpoint PUBLIK yang akan dipanggil oleh Chatbot Widget
export const askQuestion = async (req: Request, res: Response) => {
  const { businessId } = req.params; // ID Bisnis dari URL
  const { query } = req.body;        // Pertanyaan dari user

  if (!query) {
    return res.status(400).json({ message: 'Query (pertanyaan) dibutuhkan' });
  }

  try {
    // 1. Ambil semua 'otak' (knowledge) untuk bisnis ini
    const knowledge = await prisma.knowledgeBase.findMany({
      where: { businessId: Number(businessId) }
    });

    // 2. Panggil Python AI Service (di port 5002)
    const aiResponse = await axios.post(
      'http://localhost:5002/process-chat', 
      {
        query: query,
        context: knowledge // Kirim pertanyaan DAN semua data 'otak'
      }
    );

    // 3. Kembalikan jawaban dari AI (Python) ke user
    res.json(aiResponse.data);

  } catch (error: any) {
    console.error("Error calling AI service:", error.message);
    res.status(500).json({ message: 'Error di AI Service', error: error.message });
  }
};