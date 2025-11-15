import google.generativeai as genai
import os
from dotenv import load_dotenv

# Muat API key dari file .env
load_dotenv()
API_KEY = os.getenv("GEMINI_API_KEY")

if not API_KEY:
    print("="*50)
    print("ERROR: GEMINI_API_KEY tidak ditemukan di file .env")
    print("Pastikan file .env kamu sudah benar.")
    print("="*50)
else:
    try:
        genai.configure(api_key=API_KEY)
        print(f"Berhasil terhubung dengan API Key... Mengambil daftar model...\n")
        
        print("="*50)
        print("DAFTAR MODEL YANG TERSEDIA UNTUK KEY ANDA")
        print("="*50)
        
        model_found = False
        
        # Ini adalah fungsi untuk mengambil daftar semua model
        for m in genai.list_models():
            # Kita hanya peduli model yang bisa 'generateContent' (chat)
            if 'generateContent' in m.supported_generation_methods:
                model_found = True
                print(f"Nama Model: {m.name}")
                print(f"   Deskripsi: {m.description}")
                print(f"   Metode: {m.supported_generation_methods}\n")
        
        if not model_found:
            print("TIDAK DITEMUKAN model yang mendukung 'generateContent' untuk API key ini.")
        
        print("="*50)
        print("\nINSTRUKSI:")
        print("1. Salin (copy) 'Nama Model' yang paling sesuai di atas.")
        print("   (Contoh: 'models/gemini-1.0-pro' atau 'models/gemini-pro')")
        print("2. Buka file 'llm_client.py'")
        print("3. Paste nama itu ke baris 'model_name=...'")
        print("="*50)

    except Exception as e:
        print(f"\nTerjadi error saat mencoba terhubung atau mengambil model: {e}")