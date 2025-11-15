import React, { useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom'; // <-- 1. Impor Link & useNavigate
import '../AuthForm.css'; // <-- 2. Impor CSS Form kita

export function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false); // <-- 3. Tambahkan state isError
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setIsError(false); // Reset state

    try {
      const response = await axios.post('http://localhost:5001/api/auth/register', {
        email: email,
        password: password,
        name: name,
      });
      
      setIsError(false);
      setMessage(`Sukses! ${response.data.message}. Mengarahkan ke login...`);
      
      // Redirect ke halaman login setelah 2 detik
      setTimeout(() => {
        navigate('/login');
      }, 2000);
      
    } catch (error: any) {
      setIsError(true);
      setMessage(`Error: ${error.response?.data?.message || error.message}`);
    }
  };

  // 4. Ubah JSX agar sesuai dengan class CSS baru
  return (
    <>
      <h2 style={{ textAlign: 'center', marginTop: 0, fontWeight: 600 }}>Buat Akun Baru</h2>
      <form onSubmit={handleSubmit} className="auth-form">
        <div className="auth-form-group">
          <label htmlFor="name">Nama Bisnis:</label>
          <input 
            id="name"
            type="text" 
            value={name} 
            onChange={(e) => setName(e.target.value)} 
            required 
          />
        </div>
        <div className="auth-form-group">
          <label htmlFor="email">Email:</label>
          <input 
            id="email"
            type="email" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            required 
          />
        </div>
        <div className="auth-form-group">
          <label htmlFor="password">Password:</label>
          <input 
            id="password"
            type="password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            required 
          />
        </div>
        <button type="submit" className="auth-button">Register</button>
      </form>
      
      {/* Tampilkan pesan feedback (sukses atau error) */}
      {message && (
        <div className={`auth-feedback ${isError ? 'error' : 'success'}`}>
          {message}
        </div>
      )}

      {/* Tambahkan link ke halaman Login */}
      <div className="auth-link">
        Sudah punya akun? <Link to="/login">Login di sini</Link>
      </div>
    </>
  );
}