---
title: Halaman formulir kustom
minimumEdition: professional
metaDescription: "Halaman formulir langkah persetujuan kustom di NocoBase 3 Pro: batas kemampuan dan fallback, penyiapan host, komponen @nocobase/approval-ui, modul yang diizinkan, dan batas kompilasi."
---

Pro memungkinkan kustomisasi tata letak dan kontrol per langkah melalui `steps/start.tsx` (mulai dan pengajuan ulang) serta `steps/<node key>.tsx` (langkah persetujuan, penanganan, atau tembusan) di dalam paket persetujuan. Menulis atau mengimpor kode halaman formulir kustom memerlukan izin berisiko tinggi **Edit approval code** (`approvalFlows.flows/code`).

## Batas kemampuan dan mekanisme fallback

Setiap langkah persetujuan secara otomatis menghasilkan formulir bawaan dari izin field-nya. Anda tidak memerlukan halaman formulir kustom hanya untuk mengatur ulang urutan field pada formulir mulai. Ketika Anda memerlukan tata letak multi-kolom, kontrol input kustom, atau petunjuk langsung berdasarkan nilai saat ini, klik **Customize the interface with the Agent** pada tab Interface node di desainer, atau minta Agen lokal membangunnya.

Batasan utama yang perlu diperhatikan:

- **Hanya tata letak dan tampilan**: tombol tindakan, kotak komentar, pengiriman, dan izin field tetap dikelola oleh Approvals. Halaman kustom tidak dapat melewati izin field server atau menulis langsung ke tabel bisnis.
- **Petunjuk klien tidak menggantikan validasi server**: nilai langsung yang dihitung di UI hanya bersifat tampilan dan tidak pernah disimpan ke permohonan. Gunakan event untuk perhitungan sisi server yang andal atau pemeriksaan pemblokiran.
- **Kompilasi dan pratinjau per versi**: halaman dikompilasi per versi persetujuan, sehingga permohonan yang sudah diajukan selalu mempertahankan tata letak versinya. Pratinjau lebar desktop dan seluler di desainer, yang juga menandai field dapat diedit atau wajib yang terlewat.
- **Fallback otomatis saat gagal**: jika halaman kustom gagal dimuat atau dirender, atau jika upgrade menghapus paket atau komponen yang direferensikan, Approvals otomatis jatuh kembali ke formulir standar dan memberi tahu administrator di manajemen persetujuan agar pekerjaan tidak pernah terhambat.
- **Batasan yang diketahui**: relasi dan tabel anak belum memiliki kontrol halaman kustom tersendiri, dan impor aset statis langsung (gambar, font) tidak didukung.

## Penyiapan host

Halaman formulir kustom Pro mengandalkan `@nocobase/app-plugin-approvals-pro/vite` untuk berbagi `@nocobase/approval-ui` dengan aplikasi host. Templat bawaan sudah memanggil `loadAppVitePlugins()` di `vite.config.ts`; jika Anda menyesuaikan `vite.config.ts`, pertahankan pemanggilan ini di `plugins`:

```ts
import { loadAppVitePlugins } from '@nocobase/dev-config/vite/plugins';

// Di dalam createAppViteConfig(async (environment) => ({ ... })):
plugins: [
  ...(await loadAppVitePlugins({ appRoot: __dirname, environment })),
],
```

Ketika beberapa persetujuan berbagi paket npm pihak ketiga tambahan atau komponen shadcn:

- **Izinkan paket npm tambahan**: pasang paket di `dependencies` aplikasi (deployment melewatkan `devDependencies`), daftarkan di bawah `approvals.ui.packages` pada `config.yml` (atau dipisahkan koma di `APPROVALS_UI_PACKAGES`), lalu restart. Jangan daftarkan `react`, `react-dom`, `@nocobase/approval-ui`, atau paket yang bergantung pada provider global host (seperti `sonner` atau `next-themes`).
- **Pasang komponen shadcn di host**: jalankan `yes n | pnpm exec shadcn add <name>` dari root aplikasi lalu build ulang agar halaman langkah dapat mengimpor `#components/ui/<name>`. Jika hanya satu persetujuan yang membutuhkan komponen tanpa mengubah kode host, letakkan di bawah `components/ui/<name>.tsx` dalam paket (atau unggah pada aplikasi yang sedang berjalan melalui `nocobase-app approvals versions file put <key> <version> components/ui/<name>.tsx --revision <revision> --content-file ...`).

## Penulisan halaman langkah dan komponen inti

Setiap file melakukan default export komponen React tanpa props, yang bertugas menata letak dan merender field menggunakan `@nocobase/approval-ui`:

| Ekspor | Kegunaan |
| --- | --- |
| `<ApprovalFields names? className?>` | Merender daftar field dengan kontrol bawaan (semua field yang terlihat jika `names` tidak diisi; field tersembunyi dilewati) |
| `<ApprovalField name label? className? render?>` | Merender satu field sesuai status hanya-baca/tersembunyi; berikan `render` untuk kontrol kustom |
| `useField(name)` | Mengembalikan `FieldState` (`name`, `title`, `value`, `permission`, `required`, `error`, `onChange`), atau `null` jika tersembunyi |
| `useRecord()` | Nilai formulir langsung saat ini (tidak termasuk field tersembunyi), khusus untuk tampilan dan petunjuk—tidak menggantikan validasi server |
| `useTask()` | Konteks langkah: `nodeKey`, `mode` (`start`/`resubmit`/`task`/`view`), `task`, dan `document` |
| `useT()` | Fungsi bantu lokalisasi `t(key, vars?)` yang membaca `locales/` paket terlebih dahulu, lalu lokalisasi aplikasi |

Contoh tata letak berkelompok dan petunjuk kondisional (`steps/start.tsx`):

```tsx
import { ApprovalField, ApprovalFields, useRecord, useT, useTask } from '@nocobase/approval-ui';
import { Card, CardContent, CardHeader, CardTitle } from '#components/ui/card';
import { TriangleAlert } from 'lucide-react';

export default function Start() {
  const { mode } = useTask();
  const values = useRecord();
  const t = useT();
  const overLimit = Number(values.amount ?? 0) > 5000;

  return (
    <div className='grid gap-4'>
      {mode === 'resubmit' ? (
        <p className='rounded-md bg-amber-50 p-3 text-sm text-amber-900'>{t('page.returned')}</p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>{t('page.basics')}</CardTitle>
        </CardHeader>
        <CardContent className='grid gap-3 sm:grid-cols-2'>
          <ApprovalField name='title' className='sm:col-span-2' />
          <ApprovalField name='expenseType' />
          <ApprovalField name='amount' />
        </CardContent>
      </Card>
      {overLimit ? (
        <p className='flex items-center gap-2 text-sm text-amber-700'>
          <TriangleAlert className='size-4 shrink-0' />
          {t('page.overLimit', { limit: 5000 })}
        </p>
      ) : null}
      <ApprovalFields names={['expenseDate', 'description']} />
    </div>
  );
}
```

Saat menggunakan `<ApprovalField render={...} />`, render sendiri label, penanda wajib, dan pesan kesalahan, serta nonaktifkan input ketika `field.permission === 'read' || mode === 'view'`. Format nilai field mengikuti formulir bawaan: string untuk `decimal`, `YYYY-MM-DD` untuk tanggal, string ISO untuk tanggal-waktu, boolean untuk sakelar, dan nilai opsi untuk pilihan. Letakkan tata letak bersama di `components/` lokal paket, tetapi pertahankan pemanggilan `<ApprovalField>` yang dapat ditulis secara langsung di `steps/<key>.tsx` agar pemeriksaan field terlewat di desainer dapat mendeteksinya secara akurat.

## Modul yang diizinkan dan batas kompilasi

| Impor yang diizinkan | Catatan |
| --- | --- |
| `@nocobase/approval-ui`, `react`, `react/jsx-runtime` | Komponen formulir persetujuan, hook, dan React bersama dari host |
| `cn`, `class-variance-authority`, `lucide-react` | Utilitas gaya dan ikon yang dapat di-tree-shake |
| `@base-ui/react/<subpath>` | Hanya impor subpath (tanpa root `@base-ui/react`) |
| `#components/ui/<name>` | Komponen shadcn `client/components/ui/` milik host atau `components/ui/` lokal paket |
| Jalur relatif `./`, `../` | `components/`, `lib/`, `steps/` lain, dan `*.css` lokal paket (bukan `hooks/`) |
| Paket npm host tambahan | Dipasang di `dependencies` aplikasi dan didaftarkan di `approvals.ui.packages` |

- Halaman dikompilasi di server per versi dengan gaya yang dilingkupi ke kontainer formulir (portal yang dipasang di `body` sebaiknya menggunakan kelas host yang sudah ada) dan tetap terkunci pada versi pengajuan.
- Impor npm yang tidak terdaftar gagal dengan `UI_IMPORT`; impor `node:*` atau modul internal aplikasi gagal dengan `UI_COMPILE`. Versi dengan kesalahan kompilasi tidak dapat diaktifkan; kesalahan runtime otomatis jatuh kembali ke formulir bawaan.
- Relasi dan tabel anak belum memiliki kontrol halaman kustom tersendiri, impor aset statis (gambar, font) tidak didukung, dan halaman langkah tidak boleh memanggil API tulis secara langsung.
