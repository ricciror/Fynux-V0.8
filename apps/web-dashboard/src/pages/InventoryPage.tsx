// File: apps/web-dashboard/src/pages/InventoryPage.tsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/apiClient';
// Kita akan gunakan CSS yang sama dengan CRM agar konsisten
import './CrmPage.css'; 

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

export const InventoryPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fungsi untuk mengambil data produk
  const fetchProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<Product[]>('/inventory');
      setProducts(response.data);
    } catch (err) {
      console.error("Error fetching products:", err);
      setError('Gagal memuat data inventaris.');
    } finally {
      setLoading(false);
    }
  };

  // Ambil data saat komponen dimuat
  useEffect(() => {
    fetchProducts();
  }, []);

  // --- FUNGSI DELETE (Sama seperti di CRM) ---
  const handleDelete = async (productId: string) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus produk ini?")) {
      return;
    }
    setError(null);
    try {
      await apiClient.delete(`/inventory/${productId}`);
      // Update UI secara optimis
      setProducts(prevProducts => 
        prevProducts.filter(product => product.id !== productId)
      );
    } catch (err) {
      console.error("Gagal menghapus produk:", err);
      setError("Gagal menghapus produk. Coba lagi nanti.");
    }
  };

  // Helper untuk format harga (Rupiah)
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="crm-page-container">
      <div className="crm-header">
        <h1>Manajemen Inventaris (Stok)</h1>
        <Link to="/inventory/add" className="crm-add-button">
          + Tambah Produk Baru
        </Link>
      </div>

      {error && <div className="crm-error" style={{ marginBottom: '15px' }}>{error}</div>}

      <div className="crm-table-container">
        {loading && <div className="crm-loading">Memuat data produk...</div>}

        {!loading && (
          <table className="crm-table">
            <thead>
              <tr>
                <th>Nama Produk</th>
                <th>SKU</th>
                <th>Harga Jual</th>
                <th>Stok Saat Ini</th>
                <th>Ambang Batas</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {products.length === 0 && !error ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center' }}>Belum ada produk.</td>
                </tr>
              ) : !error ? (
                products.map((product) => (
                  <tr key={product.id}>
                    <td>{product.name}</td>
                    <td>{product.sku || '-'}</td>
                    <td>{formatCurrency(product.price)}</td>
                    <td style={{ fontWeight: 600, color: product.stock <= (product.lowStockThreshold || 0) ? '#dc3545' : 'inherit' }}>
                      {product.stock}
                    </td>
                    <td>{product.lowStockThreshold || '-'}</td>
                    
                    <td className="crm-action-buttons">
                      {/* TODO: Buat Link Edit */}
                      <Link to={`/inventory/edit/${product.id}`} className="crm-action-button edit">
                        Edit
                      </Link>
                      
                      <button 
                        className="crm-action-button delete"
                        onClick={() => handleDelete(product.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              ) : null}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};