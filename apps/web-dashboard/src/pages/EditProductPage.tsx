// File: apps/web-dashboard/src/pages/EditProductPage.tsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../api/apiClient';
import { ProductForm } from '../components/ProductForm'; // Impor formulir kita
import './CrmPage.css'; // Kita pakai CSS container yang sama

// Tipe data untuk Produk (sesuai schema.prisma)
interface Product {
  id: string;
  name: string;
  sku: string | null;
  description: string | null;
  price: number;
  stock: number;
  lowStockThreshold: number | null;
  createdAt: string;
}

export const EditProductPage: React.FC = () => {
  // Ambil 'id' dari URL (kita akan buat rute '/inventory/edit/:id')
  const { id: productId } = useParams<{ id: string }>(); 
  const navigate = useNavigate();
  
  const [productData, setProductData] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) return;

    const fetchProduct = async () => {
      setLoading(true);
      setError(null);
      try {
        // Panggil API 'getById' yang sudah kita buat di Node.js
        const response = await apiClient.get<Product>(`/inventory/${productId}`);
        setProductData(response.data);
      } catch (err) {
        console.error("Error fetching product details:", err);
        setError("Gagal memuat data produk. Mungkin produk tidak ditemukan.");
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [productId]);

  // Fungsi yang akan dipanggil oleh ProductForm setelah submit berhasil
  const handleSuccess = () => {
    // Arahkan pengguna kembali ke halaman daftar inventaris
    navigate('/inventory');
  };

  if (loading) {
    return <div className="crm-loading">Memuat data produk untuk diedit...</div>;
  }

  if (error) {
    return <div className="crm-error">{error}</div>;
  }

  return (
    <div className="crm-page-container">
      <div className="crm-header">
        {/* Judul "Edit Produk" akan ditampilkan oleh ProductForm */}
      </div>
      
      {/* Render ProductForm HANYA JIKA data sudah siap. */}
      {productData && (
        <ProductForm 
          initialData={productData} 
          onSuccess={handleSuccess} 
        />
      )}
    </div>
  );
};