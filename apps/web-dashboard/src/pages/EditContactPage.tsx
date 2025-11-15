import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../api/apiClient';
import { ContactForm } from '../components/ContactForm'; // Kita akan buat/modifikasi ini

// Definisikan Tipe Data Contact (sesuai dengan CrmPage.tsx)
interface Contact {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  source?: string | null;
  status?: string | null;
  stage?: string | null;
  nextFollowUpAt?: string | null;
  // ... tambahkan bidang lain jika ada di form Anda
}

export const EditContactPage: React.FC = () => {
  // Ambil 'id' dari URL, sesuai dengan 'path: "crm/edit/:id"' di main.tsx
  const { id: contactId } = useParams<{ id: string }>(); 
  const navigate = useNavigate();
  
  const [contactData, setContactData] = useState<Contact | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!contactId) return;

    const fetchContact = async () => {
      setLoading(true);
      setError(null);
      try {
        // Panggil API 'getById' yang sudah ada di Node.js
        const response = await apiClient.get<Contact>(`/crm/contacts/${contactId}`);
        setContactData(response.data);
      } catch (err) {
        console.error("Error fetching contact details:", err);
        setError("Gagal memuat data kontak. Mungkin kontak tidak ditemukan.");
      } finally {
        setLoading(false);
      }
    };

    fetchContact();
  }, [contactId]);

  // Fungsi yang akan dipanggil oleh ContactForm setelah submit berhasil
  const handleSuccess = () => {
    // Arahkan pengguna kembali ke halaman daftar CRM
    navigate('/crm');
  };

  if (loading) {
    return <div className="crm-loading">Memuat data kontak untuk diedit...</div>;
  }

  if (error) {
    return <div className="crm-error">{error}</div>;
  }

  return (
    <div className="crm-page-container">
      <div className="crm-header">
        <h1>Edit Kontak</h1>
      </div>
      
      {/* Render ContactForm HANYA JIKA data sudah siap.
        Kita teruskan 'initialData' dan 'onSuccess' sebagai props.
      */}
      {contactData && (
        <ContactForm 
          initialData={contactData} 
          onSuccess={handleSuccess} 
        />
      )}
    </div>
  );
};