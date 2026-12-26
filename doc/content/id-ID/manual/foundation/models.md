---
title: Layanan model
metaDescription: "Hubungkan 9 penyedia LLM cloud dan lokal bawaan serta gateway kompatibel OpenAI di NocoBase 3, kelola model chat, embedding, dan rerank, buat Agen Chat otomatis saat menyimpan, dan enkripsi kunci API dengan kunci master aplikasi."
---

**Layanan model** adalah **fondasi model** di dalam NocoBase 3 yang menggerakkan [Agen Chat](business-agents.md), pencarian semantik [Basis pengetahuan](knowledge.md), dan inferensi bisnis di latar belakang—berdampingan dengan [Runtime](runtimes.md) yang menggerakkan Agen Coding. Kelola LLM cloud maupun model lokal self-hosted (seperti Ollama atau vLLM) dalam satu konsol agar modul bisnis tidak perlu mengurus kunci atau SDK secara terpisah.

- **Pengelolaan admin**: **System settings › AI › Model services** (`/main/settings/models`)

![Daftar System settings › AI › Model services menampilkan entri OpenAI, Anthropic, Google Gemini, DeepSeek, Ollama on-prem, dan vLLM kompatibel OpenAI lengkap dengan jumlah model aktif dan statusnya](https://static-docs.nocobase.com/v3/manual/foundation/ai-models.webp)

## Penyedia dan jenis model yang didukung

Tersedia sembilan jenis penyedia bawaan, dan Anda dapat menambahkan beberapa entri untuk penyedia yang sama (misalnya untuk lingkungan atau akun tagihan terpisah). **Agen Coding** menggunakan kredensial yang masuk ke alat coding pada [runtime](runtimes.md) masing-masing dan tidak memakai layanan model yang dikonfigurasi di sini.

| Jenis penyedia | Endpoint bawaan | Kunci API | Jenis model yang didukung |
| --- | --- | --- | --- |
| **OpenAI** | `https://api.openai.com/v1` | Wajib | Chat, Embedding |
| **Anthropic** | `https://api.anthropic.com/v1` | Wajib | Chat |
| **Google Gemini** | `https://generativelanguage.googleapis.com/v1beta` | Wajib | Chat, Embedding |
| **DeepSeek** | `https://api.deepseek.com` | Wajib | Chat |
| **Alibaba Qwen** | `https://dashscope.aliyuncs.com/compatible-mode/v1` | Wajib | Chat, Embedding |
| **Moonshot Kimi** | `https://api.moonshot.ai/v1` | Wajib | Chat |
| **Ollama** | `http://127.0.0.1:11434/api` | Opsional (cloud) | Chat, Embedding |
| **Cohere** | `https://api.cohere.com/v2` | Wajib | Chat, Embedding, Rerank |
| **OpenAI-compatible** | URL `http(s)://` manual | Opsional | Chat, Embedding, Rerank |

Setiap jenis model memiliki peran tersendiri:

- **Chat**: Menggerakkan [Agen Chat](business-agents.md), penyusunan draf formulir AI, serta penalaran latar belakang terjadwal maupun berbasis peristiwa.
- **Embedding**: Membangun vektor semantik untuk pengindeksan dan pencarian kemiripan di [Basis pengetahuan](knowledge.md).
- **Rerank**: Menilai ulang potongan kandidat awal dari basis pengetahuan untuk mempertajam relevansi hasil pencarian.

<span id="setup-and-operational-essentials"></span>
## Pengaturan dan hal penting operasional

Klik **Add service**, pilih penyedia, lalu masukkan kredensial. Lima hal berikut menjaga proses pengaturan tetap mulus:

- **Ambil daftar model atau tambahkan dengan Model ID**: Tarik model yang tersedia setelah kunci API dimasukkan, atau tambahkan **Model ID** kustom untuk model pratinjau maupun gateway privat. Biarkan Base URL kosong untuk endpoint resmi, atau isi alamat proxy Anda.
- **Buat Agen Chat otomatis saat menyimpan**: Ketika layanan aktif memiliki model chat yang baru dicentang, proses simpan membiarkan opsi "Add Chat Agents" tetap tercentang secara bawaan dan membuat [Agen Chat](business-agents.md) yang sesuai secara otomatis—tanpa perlu pengaturan ganda di halaman Agents.
- **Pengujian tingkat layanan dan per model**: Jalankan uji koneksi pada draf pengaturan sebelum disimpan, atau uji tiap baris model satu per satu untuk segera mendeteksi kesalahan klasifikasi jenis model.
- **Jaga kestabilan dimensi embedding**: Model embedding menerima dimensi opsional (`1–8192`). Setelah basis pengetahuan membangun indeks semantik, hindari mengubah dimensi model tersebut tanpa merencanakan pembangunan ulang indeks.
- **Kunci terenkripsi dan penonaktifan aman**: Kunci API dienkripsi menggunakan kunci master aplikasi (`secrets.keys`, lihat [Konfigurasi aplikasi](../operations/configuration.md)) dan tidak pernah dikirim balik ke browser. Menonaktifkan layanan atau menghapus centang model akan menjeda Agen Chat yang bergantung padanya hingga diaktifkan kembali; menghapus layanan tetap mempertahankan riwayat percakapan, log penggunaan, dan aturan harga untuk keperluan rekonsiliasi.

> [!NOTE] Pemisahan peran dan perubahan khusus manusia (`humanOnly`)
> **Layanan model** dan [Penggunaan dan harga](usage.md) memiliki izin lihat dan kelola yang terpisah—tim keuangan dapat meninjau penggunaan tanpa mengakses kunci penyedia. Menambah, mengubah, atau menghapus layanan beserta kunci API bersifat `humanOnly` dan memerlukan sesi browser interaktif (tidak dapat dilakukan lewat kunci API).

## Mengarahkan model berdasarkan sensitivitas data dengan Agen Coding Anda

```prompt
Tambahkan pemindaian risiko otomatis ke modul peninjauan kontrak kami: setiap kali kontrak baru diunggah, jalankan model "On-prem Ollama" yang telah dikonfigurasi secara diam-diam untuk mengekstrak klausul utama, nilai total, dan risiko wanprestasi ke bidang ringkasan risiko kontrak. Jangan pernah mengirim isi kontrak ke model cloud eksternal.
```

## Dokumentasi terkait

- Konfigurasi Agen Chat yang digerakkan oleh model ini: [Agen bisnis](business-agents.md)
- Hubungkan host dan alat coding untuk Agen Coding: [Runtime](runtimes.md)
- Kelola tarif model dan periksa konsumsi tim: [Penggunaan dan harga](usage.md)
- Aktifkan pencarian semantik dengan model embedding dan rerank: [Basis pengetahuan](knowledge.md)
- Kelola enkripsi dan rotasi `secrets.keys`: [Konfigurasi aplikasi](../operations/configuration.md)
- Referensi pengembang untuk gateway model terpadu: [Develop › Agents plugin](../../core/using-plugins/agents-and-knowledge/agents.md)
