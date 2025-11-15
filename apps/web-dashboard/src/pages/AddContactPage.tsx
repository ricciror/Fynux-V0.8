import React from 'react';
import { useNavigate } from 'react-router-dom'; // 1. Impor useNavigate
import { ContactForm } from '../components/ContactForm'; // 2. Impor ContactForm
// import './AddContactPage.css'; // (Jika Anda punya styling khusus)

export const AddContactPage: React.FC = () => {
  const navigate = useNavigate(); // 3. Siapkan navigasi

  // 4. Buat fungsi callback untuk 'onSuccess'
  const handleSuccess = () => {
    // Arahkan pengguna kembali ke halaman daftar CRM
    navigate('/crm');
  };

  return (
    <div className="crm-page-container">
      {/* Judul "Tambah Kontak Baru" sekarang ada di dalam ContactForm, 
        jadi kita bisa buat header di sini lebih simpel 
      */}
      <div className="crm-header">
        <h1>Tambah Kontak Baru</h1>
      </div>

      {/* 5. Render ContactForm
           - Berikan 'onSuccess'
           - JANGAN berikan 'initialData' (agar form tahu ini mode 'Create')
      */}
      <ContactForm onSuccess={handleSuccess} />
    </div>
  );
};