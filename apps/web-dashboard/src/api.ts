// src/api.ts
import axios from 'axios';

// Buat instance axios
const api = axios.create({
  baseURL: 'http://localhost:5001/api', // Base URL backend Anda
});

// Tambahkan "Interceptor"
// Ini adalah fungsi yang berjalan SEBELUM setiap request dikirim
api.interceptors.request.use(
  (config) => {
    // Ambil token dari localStorage
    const token = localStorage.getItem('fynux_token');
    if (token) {
      // Jika token ada, tambahkan ke header Authorization
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config; // Lanjutkan request
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;