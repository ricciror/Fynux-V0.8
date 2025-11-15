// src/index.ts
// (VERSI LENGKAP DENGAN WEBHOOK & AGENT CONFIG)

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Impor rute yang sudah ada
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import knowledgeRoutes from './routes/knowledge.routes';
import chatbotRoutes from './routes/chatbot.routes';
import crmRoutes from './routes/crm.routes';
import inventoryRoutes from './routes/inventory.routes';

// --- TAMBAHKAN 2 IMPOR BARU INI ---
import webhookRoutes from './routes/webhook.routes';
import agentConfigRoutes from './routes/agentConfig.routes';

import analyticsRoutes from './routes/analytics.routes';

// Load environment variables ( .env )
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001; // Kita pakai port 5001 untuk Main API

// Middleware
app.use(cors()); // Izinkan request dari frontend
app.use(express.json()); // Izinkan server membaca JSON

// Rute Utama
app.get('/', (req, res) => {
  res.send('Selamat Datang di Fynux Main API!');
});

// === Rute API Internal (Dilindungi Auth) ===
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/knowledge', knowledgeRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/crm', crmRoutes);
app.use('/api/inventory', inventoryRoutes);

// --- TAMBAHKAN RUTE BARU INI (MASIH DI DALAM /api) ---
// Rute untuk Klien mengelola agen mereka
app.use('/api/agent-config', agentConfigRoutes);

// === Rute Webhook Eksternal (Publik) ===
// Rute ini TIDAK menggunakan /api agar mudah diakses oleh layanan eksternal (Meta)
app.use('/webhook', webhookRoutes);

// --- TAMBAHKAN ROUTE BARU INI ---
app.use('/api/analytics', analyticsRoutes);

// === Rute Webhook Eksternal (Publik) ===
app.use('/webhook', webhookRoutes);


// Jalankan Server
app.listen(PORT, () => {
  console.log(`Main API berjalan di http://localhost:${PORT}`);
});