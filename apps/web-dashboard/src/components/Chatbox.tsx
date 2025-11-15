import React, { useState, useRef, useEffect } from 'react';
import apiClient from '../api/apiClient'; // <-- 1. Kita butuh apiClient lagi untuk /history
import './Chatbox.css';

// Tipe data untuk setiap pesan (Tidak berubah)
interface ChatMessage {
  sender: 'user' | 'ai';
  text: string;
}

// URL backend Node.js (Tidak berubah)
const CHAT_API_URL = 'http://localhost:5001/api/chatbot/query';

export function Chatbox() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  // 2. State pesan awal KOSONG, kita akan isi dari history
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  // 3. State baru untuk loading history
  const [loadingHistory, setLoadingHistory] = useState(true);

  const messageListRef = useRef<HTMLDivElement>(null);

  // Auto-scroll (Tidak berubah)
  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    }
  }, [messages]);

  // ============================================
  // === LANGKAH 5.4: FETCH HISTORY ON MOUNT ===
  // ============================================
  useEffect(() => {
    // Fungsi ini hanya dijalankan saat chatbox pertama kali dimuat
    const fetchHistory = async () => {
      setLoadingHistory(true);
      try {
        // Panggil endpoint /history menggunakan apiClient (karena ini JSON)
        const response = await apiClient.get<ChatMessage[]>('/chatbot/history');
        // Masukkan history ke state + pesan selamat datang
        setMessages([
          { sender: 'ai', text: "Halo! Riwayat percakapan Anda telah dimuat." },
          ...response.data // response.data sudah dalam format ChatMessage[]
        ]);
      } catch (error) {
        console.error("Gagal mengambil riwayat chat:", error);
        setMessages([{ sender: 'ai', text: "Maaf, gagal memuat riwayat percakapan." }]);
      } finally {
        setLoadingHistory(false);
      }
    };

    fetchHistory();
  }, []); // <-- Array dependency kosong berarti hanya jalan sekali

  // --- handleSendQuery (Tidak berubah signifikan) ---
  const handleSendQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isLoading) return;

    const userMessage: ChatMessage = { sender: 'user', text: query };
    setMessages((prev) => [
      ...prev,
      userMessage,
      { sender: 'ai', text: '' }
    ]);
    setQuery('');
    setIsLoading(true);

    try {
      const token = localStorage.getItem('fynux_token');
      const response = await fetch(CHAT_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ query: query })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Error: ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error("Gagal membaca stream respons.");
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunkText = decoder.decode(value);
        setMessages((prev) => {
          const newMessages = [...prev];
          const lastMessage = newMessages[newMessages.length - 1];
          // Tambahkan chunk ke pesan AI terakhir
          // Pastikan lastMessage ada sebelum menambah teks
          if (lastMessage) {
              lastMessage.text += chunkText;
          }
          return newMessages;
        });
      }

    } catch (error) {
      const errorMessage = (error instanceof Error) ? error.message : "Gagal terhubung.";
      setMessages((prev) => {
        const newMessages = [...prev];
        const lastMessage = newMessages[newMessages.length - 1];
        if (lastMessage) { // Pastikan lastMessage ada
            lastMessage.text = `Error: ${errorMessage}`;
        } else { // Jika stream gagal sebelum bubble AI dibuat
            newMessages.push({ sender: 'ai', text: `Error: ${errorMessage}` });
        }
        return newMessages;
      });
    } finally {
      setIsLoading(false);
    }
  };

  // --- JSX (Tambahkan penanganan loading history) ---
  return (
    <div className="chatbox-container">
      <div className={`chat-window ${isOpen ? 'open' : ''}`}>
        <div className="chat-header">
          <h3>FYNUX AI Assistant</h3>
          <button onClick={() => setIsOpen(false)} className="close-btn">×</button>
        </div>

        <div className="chat-messages" ref={messageListRef}>
          {/* 4. Tampilkan pesan loading jika history belum siap */}
          {loadingHistory ? (
             <div className="message-bubble ai loading">Memuat riwayat...</div>
          ) : (
            messages.map((msg, index) => (
              <div key={index} className={`message-bubble ${msg.sender}`}>
                {/* Indikator loading hanya tampil di bubble AI terakhir yg kosong */}
                {isLoading && index === messages.length - 1 && msg.sender === 'ai' && msg.text === '' ? (
                  <div className="loading-indicator"> {/* Ganti nama class agar styling tidak bentrok */}
                    <span></span><span></span><span></span>
                  </div>
                ) : (
                  // Render teks seperti biasa
                  msg.text
                )}
              </div>
            ))
          )}
        </div>

        <form className="chat-input-form" onSubmit={handleSendQuery}>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ketik pertanyaan Anda..."
            disabled={isLoading || loadingHistory} // <-- Disable juga saat loading history
          />
          <button type="submit" disabled={isLoading || loadingHistory}>
            Send
          </button>
        </form>
      </div>

      <button onClick={() => setIsOpen(!isOpen)} className="chat-fab">
        {/* ... (SVG tidak berubah) ... */}
         <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193l-3.72 3.72a.75.75 0 0 1-1.06 0l-3.72-3.72C9.347 16.9 8.5 15.936 8.5 14.8v-4.286c0-.97.616-1.813 1.5-2.097L16.5 5.25z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12.75 6.03v.006A4.5 4.5 0 0 1 17.25 10.5v4.838a2.25 2.25 0 0 1-2.012 2.246l-3.72 3.72a.75.75 0 0 1-1.06 0l-3.72-3.72A2.25 2.25 0 0 1 4.5 15.338V10.5a4.5 4.5 0 0 1 4.5-4.47v-.006c0-.46.374-.83.83-.83h1.09c.456 0 .83.37.83.83z" />
          </svg>
      </button>
    </div>
  );
}

// Anda mungkin perlu menambahkan sedikit CSS untuk .loading-indicator
// di Chatbox.css