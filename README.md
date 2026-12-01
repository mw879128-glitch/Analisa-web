# 🔍 Chrome CDP Network & Command Analyzer

Ekstensi Google Chrome (Manifest V3) yang memanfaatkan **Chrome DevTools Protocol (`chrome.debugger` API)** untuk membaca, memantau, dan menganalisis seluruh perintah jaringan (*HTTP Requests*), *POST Payload*, serta isi *Response Body* (JSON, HTML, Script) secara *real-time* melalui **Chrome Side Panel**.

## ✨ Fitur Utama
- **Pembaca Response Body Penuh:** Mengambil isi balasan server (`Network.getResponseBody`) yang tidak bisa diakses oleh `webRequest` biasa.
- **Pelacak Request & Payload:** Mencatat metode HTTP (`GET`, `POST`, `PUT`, `DELETE`), URL tujuan, status kode, dan data *payload* yang dikirim.
- **Antarmuka Side Panel Real-Time:** Menampilkan log aktivitas jaringan langsung di sisi layar browser tanpa mengganggu halaman utama.
- **Filter & Ekspor JSON:** Menyaring jenis *resource* (API/XHR, Document, Script) dan mengunduh hasil analisa ke dalam file `.json`.

## 🚀 Cara Instalasi (Mode Pengembang)
1. Clone atau unduh repositori ini ke komputer Anda:
   
```bash
   git clone [https://github.com/username-anda/chrome-cdp-network-analyzer.git](https://github.com/username-anda/chrome-cdp-network-analyzer.git)
   
```
2. Buka browser Google Chrome dan kunjungi `chrome://extensions/`.
3. Aktifkan **Developer mode** (Mode pengembang) di pojok kanan atas.
4. Klik tombol **Load unpacked** dan pilih folder `chrome-cdp-network-analyzer`.

## 📖 Cara Penggunaan
1. Buka situs web yang ingin Anda analisis.
2. Klik ikon ekstensi **Chrome CDP Network Analyzer** di toolbar Chrome untuk membuka **Side Panel**.
3. Klik tombol **Mulai Pantau Tab Ini**. (Chrome akan menampilkan banner informasi bahwa tab sedang di-debug).
4. Muat ulang (*Refresh*) halaman situs untuk menangkap seluruh perintah awal, atau lakukan interaksi di halaman tersebut.
5. Klik pada salah satu daftar *request* di Side Panel untuk melihat detail *Request Payload* dan *Response Body*.

## ⚠️ Catatan Teknis & Keamanan
- **Satu Debugger per Tab:** Chrome hanya mengizinkan satu sesi *debugger* pada satu tab. Membuka *Inspect Element (DevTools)* akan memutus koneksi ekstensi secara otomatis.
- **Privasi:** Alat ini ditujukan untuk keperluan pengembangan, *debugging*, dan edukasi lokal. Hindari membagikan hasil ekspor log yang berisi token autentikasi atau kredensial sensitif ke publik.

## 📄 Lisensi
MIT License - Bebas digunakan dan dimodifikasi.
