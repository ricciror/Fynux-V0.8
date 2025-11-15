// File: apps/web-dashboard/src/components/ProductForm.tsx
import React,
{
  useState,
  useEffect
} from 'react';
import apiClient from '../api/apiClient';
// Kita akan gunakan CSS yang sama dengan ContactForm agar konsisten
import './ContactForm.css';

// Tipe data untuk props
interface ProductData {
  id?: string;
  name: string;
  sku?: string | null;
  description?: string | null;
  price: number;
  stock: number;
  lowStockThreshold?: number | null;
}

// Tipe data untuk state form
interface FormData {
  name: string;
  sku: string;
  description: string;
  price: string; // Gunakan string untuk input form
  stock: string; // Gunakan string untuk input form
  lowStockThreshold: string; // Gunakan string untuk input form
}

// Props yang diterima komponen
interface ProductFormProps {
  initialData?: ProductData | null; // Opsional, untuk mode edit
  onSuccess: () => void; // Wajib, untuk navigasi setelah sukses
}

export const ProductForm: React.FC<ProductFormProps> = ({ initialData, onSuccess }) => {
  // Cek mode berdasarkan props
  const isEditMode = Boolean(initialData);

  const [formData, setFormData] = useState<FormData>({
    name: '',
    sku: '',
    description: '',
    price: '0',
    stock: '0',
    lowStockThreshold: '5',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- EFEK UNTUK MENGISI FORM SAAT MODE EDIT ---
  useEffect(() => {
    if (isEditMode && initialData) {
      // Isi state form dengan data yang ada
      setFormData({
        name: initialData.name,
        sku: initialData.sku || '',
        description: initialData.description || '',
        price: initialData.price.toString(),
        stock: initialData.stock.toString(),
        lowStockThreshold: (initialData.lowStockThreshold || 0).toString(),
      });
    }
  }, [isEditMode, initialData]);

  // --- HANDLER ---
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Siapkan payload data (konversi ke number jika perlu)
    const payload = {
      ...formData,
      price: parseFloat(formData.price),
      stock: parseInt(formData.stock),
      lowStockThreshold: parseInt(formData.lowStockThreshold),
    };

    try {
      if (isEditMode) {
        // --- LOGIKA EDIT (PUT) ---
        if (!initialData?.id) {
          throw new Error("Product ID tidak ditemukan untuk edit.");
        }
        await apiClient.put(`/inventory/${initialData.id}`, payload);
      } else {
        // --- LOGIKA CREATE (POST) ---
        await apiClient.post('/inventory', payload);
      }

      // Jika sukses, panggil callback onSuccess
      onSuccess();

    } catch (err: any) {
      console.error("Gagal menyimpan produk:", err);
      const errorMsg = err.response?.data?.message || 'Gagal menyimpan produk.';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      <h2>{isEditMode ? 'Edit Produk' : 'Tambah Produk Baru'}</h2>

      {error && <div className="form-error">{error}</div>}

      <div className="form-grid">
        {/* Kolom Kiri */}
        <div className="form-column">
          <div className="form-group">
            <label htmlFor="name">Nama Produk*</label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="sku">SKU (Stock Keeping Unit)</label>
            <input
              type="text"
              id="sku"
              name="sku"
              value={formData.sku}
              onChange={handleChange}
              placeholder="Contoh: FYN-KOP-A01"
            />
          </div>

          <div className="form-group">
            <label htmlFor="price">Harga Jual (Rp)*</label>
            <input
              type="number"
              id="price"
              name="price"
              value={formData.price}
              onChange={handleChange}
              min="0"
              required
            />
          </div>
        </div>

        {/* Kolom Kanan */}
        <div className="form-column">
          <div className="form-group">
            <label htmlFor="stock">Stok Saat Ini*</label>
            <input
              type="number"
              id="stock"
              name="stock"
              value={formData.stock}
              onChange={handleChange}
              min="0"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="lowStockThreshold">Ambang Batas Stok Rendah</label>
            <input
              type="number"
              id="lowStockThreshold"
              name="lowStockThreshold"
              value={formData.lowStockThreshold}
              onChange={handleChange}
              min="0"
            />
          </div>
        </div>
      </div>

      {/* Field Deskripsi (Lebar Penuh) */}
      <div className="form-group form-group-full">
        <label htmlFor="description">Deskripsi Produk</label>
        <textarea
          id="description"
          name="description"
          rows={4}
          value={formData.description}
          onChange={handleChange}
        ></textarea>
      </div>

      <div className="form-actions">
        <button type="button" onClick={onSuccess} disabled={loading} className="cancel-button">
          Batal
        </button>
        <button type="submit" disabled={loading} className="save-button">
          {loading ? 'Menyimpan...' : (isEditMode ? 'Simpan Perubahan' : 'Simpan Produk')}
        </button>
      </div>
    </form>
  );
};