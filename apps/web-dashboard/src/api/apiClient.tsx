import axios from 'axios';
// Perhatikan: Kita tidak lagi mengimpor 'InternalAxiosRequestConfig'

// URL backend Node.js kamu
const API_BASE_URL = 'http://localhost:5001/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

// Ini adalah "Interceptor"
apiClient.interceptors.request.use(
  
  // =============================================
  // === PERBAIKAN #1: GANTI TIPE MENJADI 'any' ===
  // =============================================
  (config: any) => { 
    
    // =============================================
    // === PERBAIKAN #2: GANTI NAMA TOKEN ===
    // =============================================
    const token = localStorage.getItem('fynux_token'); // <-- Diubah dari 'authToken'
    
    // 2. Jika token ada, tambahkan ke header Authorization
    if (token) {
      if (config.headers) {
        config.headers['Authorization'] = `Bearer ${token}`;
      }
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default apiClient;