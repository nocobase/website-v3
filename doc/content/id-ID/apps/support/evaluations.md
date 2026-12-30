---
title: "Evaluasi"
description: "NocoSupport memeriksa kinerja setiap skill agen pada kasus uji nyata dengan set evaluasi tetap: lihat hasilnya di halaman Evaluations, bandingkan dengan evaluasi sebelumnya, dan jalankan evaluasi di halaman tersebut atau melalui baris perintah."
---

Sebelum dan sesudah Anda mengubah suatu skill atau mengganti model, Anda dapat memeriksa kinerja agen dengan **Evaluations**. Setiap skill memiliki **Eval set** tetap yang terdiri atas kasus uji dari tiket nyata, misalnya tag apa yang seharusnya ditambahkan oleh pemilahan, pertanyaan mana yang wajib diteruskan balasan otomatis ke tim Anda, dan sumber mana yang harus ditemukan oleh investigasi. Set evaluasi ini tersimpan di `ai/evals/` pada repositori kode.

## Halaman Evaluations

Buka di **System settings › AI › Evaluations**. Setiap set evaluasi menampilkan hal yang diperiksa, daftar kasus ujinya, serta hasil setiap evaluasi:

- **Pass rate**: persentase kasus uji yang dinilai benar pada setiap putaran. Evaluasi dinyatakan lulus hanya jika mencapai ambang batas (misalnya 90%).
- **Single-attempt pass rate**: persentase putaran yang dinilai benar, dengan menghitung semua putaran dari seluruh kasus uji secara gabungan.
- **Size**: jumlah kasus uji, dan berapa putaran setiap kasus uji dijalankan.
- **Model** dan versi **Skill**: model dan versi skill yang digunakan dalam evaluasi tersebut.

Buka sebuah evaluasi untuk melihat hasil tiap putaran dari setiap kasus uji, serta bagian **Against the evaluation before**: apabila model, versi skill, atau set evaluasi berbeda dari evaluasi sebelumnya, perbedaan itu ditandai agar Anda mudah mengetahui sumber perubahannya.

Ketika model tidak tersedia (ada masalah pada konfigurasi, kunci API, atau kuota), evaluasi ditandai **Unverified** dan tidak memiliki skor.

![Halaman Evaluations yang menampilkan tingkat kelulusan terbaru setiap skill beserta riwayat evaluasi sebelumnya](https://static-docs.nocobase.com/v3/apps/support/evaluations.webp)

## Menjalankan evaluasi

Pengguna dengan izin **Run evaluations** dapat memulai evaluasi dari halaman **Evaluations**: pilih model dan jumlah putaran untuk setiap kasus uji (1 hingga 10). Secara bawaan, hanya supervisor yang memiliki izin ini.

Pengembang juga dapat menjalankannya dari baris perintah, misalnya:

```bash
pnpm nocobase app eval-triage --runs 3
```

Setiap skill memiliki perintahnya masing-masing: `eval-triage`, `eval-auto-reply`, `eval-grouping`, `eval-group-brief`, `eval-insight`, `eval-translation`, `eval-brief`, `eval-reply-draft`, `eval-assistant`, dan `eval-investigation`. Hasilnya juga muncul di halaman **Evaluations**.

Evaluasi memanggil model yang sebenarnya dan dikenakan biaya sesuai penggunaan.

## Kapan perlu melakukan evaluasi

- **Sebelum dan sesudah mengubah skill**: jalankan sekali sebelum Anda mengubah skill di **System settings › AI › Skills**, lalu jalankan lagi sesudahnya untuk membandingkan.
- **Sebelum dan sesudah mengganti model**: sebelum mengganti model di [halaman Agen](agents.md#basics), jalankan sekali dengan model baru.
- **Setelah menemukan masalah**: pengembang dapat mengubah kesalahan yang ditemukan pengguna menjadi kasus uji baru di dalam set evaluasi agar kesalahan serupa tidak terulang.
