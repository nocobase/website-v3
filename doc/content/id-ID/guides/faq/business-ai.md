---
title: "Bagaimana cara menambahkan asisten AI ke aplikasi saya? Bisakah saya menggunakan ulang karyawan AI?"
deprecated: true
---

Plugin Agents menambahkan percakapan AI, koneksi model, Skills, dan pemanggilan alat ke dalam aplikasi bisnis. Fungsinya melayani pengguna aplikasi, berbeda dari Coding Agent yang memodifikasi kode sumber di direktori pengembangan Anda. Lihat [plugin Agents](../../core/using-plugins/agents-and-knowledge/agents.md).

Daftarkan plugin tersebut, hubungkan antarmuka chat dan administrasi, konfigurasikan model yang tersedia, lalu tentukan alat bisnis mana yang boleh dipanggil asisten. Untuk mengkueri pesanan, misalnya, hubungkan alat kueri pesanan dan batasi cakupan datanya berdasarkan identitas pemanggil sebenarnya. Menghubungkan model tidak otomatis membuka akses ke data bisnis. Tambahkan [plugin basis pengetahuan](../../core/using-plugins/agents-and-knowledge/knowledge.md) jika Anda perlu mengambil dokumen pengetahuan.

Konfigurasi karyawan AI dari NocoBase 2 tidak bisa langsung diaktifkan sebagai plugin V3. Anda dapat menggunakan ulang tanggung jawab dan prompt-nya sebagai kebutuhan fungsional, tetapi alat, pengetahuan, dan izin harus dihubungkan kembali serta diverifikasi melalui antarmuka V3. Jangan berasumsi konfigurasi atau riwayat percakapan yang ada dapat diimpor secara langsung.

Setelah deployment, AI bisnis tetap memerlukan akses ke layanan model beserta konfigurasi yang sesuai. Akun agen pengembangan tidak otomatis mengonfigurasi model untuk aplikasi produksi.
