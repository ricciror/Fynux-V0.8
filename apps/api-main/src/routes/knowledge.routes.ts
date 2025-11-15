import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { createKnowledge, getKnowledge, deleteKnowledge } from '../controllers/knowledge.controller';
import axios from 'axios';

const router = Router();

// Definisikan URL server AI Python kamu
const PYTHON_AI_API_URL = 'http://127.0.0.1:5002';

// === AKTIFKAN KEMBALI AUTH MIDDLEWARE ===
router.use(authMiddleware);
// =====================================

// Rute CRUD MySQL (Tidak berubah)
router.post('/', createKnowledge);
router.get('/', getKnowledge);
router.delete('/:id', deleteKnowledge);

// Rute Ingest AI (Tidak berubah, tapi sekarang terproteksi auth lagi)
router.post('/ingest', async (req, res) => {
  try {
    const { id, text } = req.body;
    if (!id || !text) {
      return res.status(400).json({ status: 'error', message: 'Field "id" dan "text" kosong.' });
    }

    console.log(`[Node.js] Meneruskan request ingest (ID: ${id}) ke Python...`);
    // PENTING: Panggilan ini dari Node.js ke Python TIDAK perlu token,
    // karena endpoint /ingest Python tidak terproteksi.
    const pythonResponse = await axios.post(`${PYTHON_AI_API_URL}/ingest`, { id, text });

    console.log(`[Node.js] Respons dari Python: ${pythonResponse.data.message}`);
    return res.status(200).json(pythonResponse.data);

  } catch (error) {
    let errorMessage = 'Terjadi error yang tidak diketahui';
    if (error instanceof Error) { errorMessage = error.message; }
    console.error('[Node.js] Error saat /ingest:', errorMessage);

    if (axios.isAxiosError(error) && error.response) {
      return res.status(error.response.status).json(error.response.data);
    }
    return res.status(500).json({ status: 'error', message: 'Internal server error Node.js' });
  }
});

export default router;