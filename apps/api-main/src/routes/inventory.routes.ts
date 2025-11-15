// File: apps/api-main/src/routes/inventory.routes.ts
// (VERSI PERBAIKAN)

import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  searchProducts, // --- 1. TAMBAHKAN IMPORT INI ---
} from '../controllers/inventory.controller';

const router = Router();

// Semua rute di file ini akan dilindungi oleh authMiddleware
router.use(authMiddleware);

// Definisi Rute CRUD
router.post('/', createProduct);       // POST /api/inventory
router.get('/', getProducts);         // GET /api/inventory

// --- 2. TAMBAHKAN RUTE SEARCH DI SINI (SEBELUM /:id) ---
router.get('/search', searchProducts);  // GET /api/inventory/search?q=...

router.get('/:id', getProductById);   // GET /api/inventory/:id
router.put('/:id', updateProduct);    // PUT /api/inventory/:id
router.delete('/:id', deleteProduct); // DELETE /api/inventory/:id

export default router;