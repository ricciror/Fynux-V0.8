// File: apps/api-main/src/controllers/inventory.controller.ts
// (VERSI PERBAIKAN FINAL 2 - Menghapus 'mode: insensitive')

import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { prisma } from '../db';
import { Prisma } from '@prisma/client'; // Import Prisma untuk tipe

// Helper function
const getBusinessIdFromUserId = async (userId: number) => {
  const business = await prisma.business.findUnique({
    where: { ownerUserId: userId },
    select: { id: true },
  });
  return business?.id;
};

// 1. CREATE Product
export const createProduct = async (req: AuthRequest, res: Response) => {
  const { name, sku, description, price, stock, lowStockThreshold } = req.body;
  const userId = req.user!.userId!;

  if (!name || price === undefined || stock === undefined) {
    return res.status(400).json({ message: 'Nama, harga, dan stok wajib diisi.' });
  }

  try {
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) {
      return res.status(404).json({ message: 'Bisnis tidak ditemukan untuk user ini.' });
    }

    const newProduct = await prisma.product.create({
      data: {
        name,
        sku: sku || null,
        description: description || null,
        price: parseFloat(price),
        stock: parseInt(stock),
        lowStockThreshold: lowStockThreshold ? parseInt(lowStockThreshold) : 5,
        businessId: businessId, 
      },
    });
    res.status(201).json(newProduct);
  } catch (error) {
    console.error("Error creating product:", error);
    res.status(500).json({ message: 'Internal server error', error });
  }
};

// 2. GET All Products
export const getProducts = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId!;
  try {
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) {
      return res.json([]); 
    }

    const products = await prisma.product.findMany({
      where: { businessId: businessId }, 
      orderBy: { createdAt: 'desc' },
    });
    res.json(products);
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ message: 'Internal server error', error });
  }
};

// 3. GET Product By ID
export const getProductById = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId!;
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ message: 'ID produk diperlukan.' });
  }

  try {
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) {
      return res.status(404).json({ message: 'Bisnis tidak ditemukan untuk user ini.' });
    }

    const product = await prisma.product.findFirst({
      where: {
        id: id,
        businessId: businessId, 
      },
    });

    if (!product) {
      return res.status(404).json({ message: 'Produk tidak ditemukan atau Anda tidak memiliki akses' });
    }
    res.json(product);
  } catch (error) {
    console.error("Error fetching product by id:", error);
    res.status(500).json({ message: 'Internal server error', error });
  }
};

// 4. UPDATE Product
export const updateProduct = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId!;
  const { id } = req.params;
  const { name, sku, description, price, stock, lowStockThreshold } = req.body;

  if (!id) {
    return res.status(400).json({ message: 'ID produk diperlukan.' });
  }

  try {
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) {
      return res.status(404).json({ message: 'Bisnis tidak ditemukan untuk user ini.' });
    }

    const existingProduct = await prisma.product.findFirst({
      where: { 
        id: id,
        businessId: businessId, 
      },
    });

    if (!existingProduct) {
      return res.status(404).json({ message: 'Produk tidak ditemukan atau Anda tidak memiliki akses' });
    }

    const updateData: Prisma.ProductUpdateInput = {};
    if (name !== undefined) updateData.name = name;
    if (sku !== undefined) updateData.sku = sku;
    if (description !== undefined) updateData.description = description;
    if (price !== undefined) updateData.price = parseFloat(price);
    if (stock !== undefined) updateData.stock = parseInt(stock);
    if (lowStockThreshold !== undefined) updateData.lowStockThreshold = parseInt(lowStockThreshold);

    const updatedProduct = await prisma.product.update({
      where: { id: id },
      data: updateData, 
    });
    res.json(updatedProduct);
  } catch (error) {
    console.error("Error updating product:", error);
    res.status(500).json({ message: 'Internal server error', error });
  }
};

// 5. DELETE Product
export const deleteProduct = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId!;
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ message: 'ID produk diperlukan.' });
  }

  try {
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) {
      return res.status(404).json({ message: 'Bisnis tidak ditemukan untuk user ini.' });
    }

    const existingProduct = await prisma.product.findFirst({
      where: { 
        id: id,
        businessId: businessId, 
      },
    });

    if (!existingProduct) {
      return res.status(404).json({ message: 'Produk tidak ditemukan atau Anda tidak memiliki akses' });
    }

    await prisma.product.delete({
      where: { id: id },
    });
    res.status(204).send(); // 204 No Content
  } catch (error) {
    console.error("Error deleting product:", error);
    res.status(500).json({ message: 'Internal server error', error });
  }
};

// 6. SEARCH Products (Untuk AI Agent)
export const searchProducts = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId!;
  const { q } = req.query; 

  if (!q) {
    return res.status(400).json({ message: 'Query parameter "q" diperlukan.' });
  }

  try {
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) {
      return res.json([]); 
    }

    const products = await prisma.product.findMany({
      where: {
        businessId: businessId, 
        name: {
          contains: q as string,
          // --- BARIS 'mode: "insensitive"' DIHAPUS DARI SINI ---
        },
      },
      select: {
        id: true,
        name: true,
        price: true,
        stock: true,
        sku: true,
      },
      take: 10, 
    });

    res.json(products);
  } catch (error) {
    console.error("Error searching products:", error);
    res.status(500).json({ message: 'Internal server error' });
  }
};