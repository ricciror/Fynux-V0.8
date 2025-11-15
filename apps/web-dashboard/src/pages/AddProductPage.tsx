// File: apps/web-dashboard/src/pages/AddProductPage.tsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ProductForm } from '../components/ProductForm'; // Impor formulir kita
import './CrmPage.css'; // Kita pakai CSS container yang sama

export const AddProductPage: React.FC = () => {
  const navigate = useNavigate();

  // Fungsi ini akan dipanggil oleh ProductForm saat sukses
  const handleSuccess = () => {
    // Arahkan pengguna kembali ke halaman daftar inventaris
    navigate('/inventory');
  };

  return (
    <div className="crm-page-container">
      <div className="crm-header">
        {/* Judul "Tambah Produk Baru" akan ditampilkan oleh ProductForm */}
      </div>

      {/* Render ProductForm:
        - Berikan callback 'onSuccess'
        - JANGAN berikan 'initialData' (agar form tahu ini mode 'Create')
      */}
      <ProductForm onSuccess={handleSuccess} />
    </div>
  );
};