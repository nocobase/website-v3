---
title: Penjadwal
metaDescription: "Hubungkan jadwal berkala @nocobase/jobs ke UI admin di NocoBase 3 menggunakan @nocobase/app-plugin-scheduler: penemuan otomatis melalui meta, menyerahkan pekerjaan berat ke JobExecutor, pengaturan retensi online, lease tumpang tindih terdistribusi, penyensoran ringkasan, API manajemen HTTP, dan probe kesiapan klaster."
---

`ScheduleExecutor` di [Tugas latar belakang](jobs.md) menjalankan tugas berkala yang didefinisikan dalam kode sesuai jadwal, sementara `@nocobase/app-plugin-scheduler` (sudah terpasang dan aktif secara default) membawa jadwal terpilih ke bawah pengelolaan terpusat: menyinkronkannya secara otomatis ke UI admin, mencatat setiap eksekusi ke riwayat, mencegah tumpang tindih multi-instans melalui lease terdistribusi, serta menyediakan kontrol aktif/nonaktif dan pemicuan manual, alih-alih bertindak sebagai mesin penjadwalan terpisah.

> [!TIP]
> Untuk panduan administrator tentang melihat, mengaktifkan/menonaktifkan, atau menjalankan tugas secara manual di UI, lihat [Tugas terjadwal](../../../manual/foundation/schedules.md). Untuk opsi dasar aturan jadwal (`cron`, `every`, `tz`, `triggerNow`) dan penulisan tugas latar belakang sekali jalan, lihat [Tugas latar belakang](jobs.md).

## Menghubungkan jadwal berkala ke UI admin

### Penemuan otomatis jadwal terlihat melalui meta

Aplikasi maupun plugin mana pun cukup mendaftarkan tugas berkalanya seperti biasa melalui `jobExecutorServiceToken` dari `@nocobase/app-server/jobs` lalu menyetel `meta.visibility` ke `'business'` atau `'system'`. `@nocobase/app-plugin-scheduler` kemudian menyinkronkannya secara otomatis ke **System settings › Automation › Schedules** (`/settings/automation/schedules`) dan mencatat riwayat eksekusinya:

```ts
// server/providers/daily-summary.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { APP_NS } from '@nocobase/i18n';
import type { ScheduleExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export default class DailySummaryProvider extends ServiceProvider<Application> {
  readonly name = 'app/daily-summary';
  private schedule?: ScheduleExecutor;

  override async boot(): Promise<void> {
    if (!this.app.container.has(jobExecutorServiceToken)) return;
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.schedule = jobs.getScheduleExecutor('@my-app/reports');

    await this.schedule.addJob({
      name: 'generate-summary',
      options: { cron: '0 2 * * *', tz: 'UTC' },
      payload: {},
      meta: {
        visibility: 'business',
        title: { key: 'schedules.dailySummary.title', ns: APP_NS },
        description: { key: 'schedules.dailySummary.description', ns: APP_NS },
        overlap: 'skip',
        pausable: true,
        manualTrigger: true,
      },
      execute: async (context) => {
        context.signal.throwIfAborted();
        const processed = await runDailySummary(context.signal);
        return { processedOrders: processed };
      },
    });
  }

  override async start(): Promise<void> {
    await this.schedule?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.schedule?.shutdown();
  }
}
```

Perhatikan tiga perilaku bawaan saat mendeklarasikan `meta`:

- **Visibilitas dan batas frekuensi**: `meta.visibility` bernilai default `'internal'` (dikecualikan dari halaman admin dan riwayat eksekusi); setel `'business'` atau `'system'` untuk memasukkannya ke bawah pengelolaan. Tugas polling berfrekuensi tinggi dengan interval di bawah 60 detik sebaiknya tidak diekspos sebagai jadwal terlihat agar tidak membengkakkan tabel riwayat (pendaftaran akan mencatat peringatan).
- **Kontrol operasi nonaktif secara default**: Baik `meta.pausable` maupun `meta.manualTrigger` bernilai default `false`. Jika tidak diaktifkan secara eksplisit, endpoint aktif/nonaktif dan pemicuan manual mengembalikan `403 SCHEDULE_OPERATION_DISABLED`. Apabila kode kemudian mengubah `pausable` dari `true` kembali ke `false`, sinkronisasi saat startup berikutnya otomatis memaksa jadwal kembali aktif.
- **Nilai kembalian ringkasan eksekusi**: `execute` secara opsional dapat mengembalikan objek biasa (seperti `{ processedOrders: processed }`), yang secara otomatis disensor oleh plugin, dicatat di log kejadian eksekusi, dan ditampilkan di UI.

### Pola yang disarankan: Menyerahkan pekerjaan berat ke JobExecutor

Handler jadwal berjalan di dalam jendela heartbeat lease basis data dan tidak ditujukan untuk eksekusi eksklusif berdurasi panjang atau komputasi terpecah yang berat. Pola yang disarankan adalah meminta tugas terjadwal memeriksa prasyarat, memasukkan tugas latar belakang sekali jalan ke antrean, lalu mengembalikan ringkasan tanda terima, sambil menyerahkan pekerjaan berdurasi panjang ke [Tugas latar belakang sekali jalan](jobs.md#tugas-latar-belakang-sekali-jalan):

```ts
// Resolusi executor tugas bisnis di boot() Provider yang sama
const reportJobs = jobs.getJobExecutor('@my-app/reports');

await this.schedule.addJob({
  name: 'dispatch-daily-export',
  options: { cron: '0 3 * * *', tz: 'UTC' },
  payload: {},
  meta: {
    visibility: 'business',
    title: { key: 'schedules.dailyExport.title', ns: APP_NS },
    overlap: 'skip',
    pausable: true,
    manualTrigger: true,
  },
  execute: async (context) => {
    const receipt = await reportJobs.addJob(
      new ExportOrdersJob({ reportId: `daily-${context.jobId}`, branch: 'all' }),
    );
    return { queuedJobId: receipt.jobId };
  },
});
```

## Konfigurasi, izin halaman, dan kustomisasi

### `server/config/scheduler.ts` dan variabel lingkungan

Templat default sudah memanggil `defineSchedulerConfig()` (dari `@nocobase/app-plugin-scheduler/server`) di `server/config/scheduler.ts`. Dua pengaturan retensi berlaku langsung tanpa restart, sedangkan dua pengaturan deployment lainnya memerlukan restart:

| Kunci konfigurasi | Variabel lingkungan | Default dan rentang | Mode penerapan dan catatan |
| --- | --- | --- | --- |
| `scheduler.retentionDays` | `SCHEDULER_RETENTION_DAYS` | `90` (bilangan bulat `1..3650`) | Langsung (`read-on-use`), diterapkan pada pembersihan berikutnya |
| `scheduler.maxOccurrencesPerSchedule` | `SCHEDULER_MAX_OCCURRENCES_PER_SCHEDULE` | `1000` (bilangan bulat `100..50000`) | Langsung (`read-on-use`), diterapkan pada pembersihan berikutnya |
| `scheduler.jobs` | `SCHEDULER_JOBS` | Tidak disetel (mengikuti `jobs.default`) | Perlu restart, baca-saja di UI; hanya mengontrol backend yang dipakai tugas pemeliharaan milik plugin (`prune-occurrences`), dan meneruskan nama yang tidak ada di `jobs.backends` akan memblokir startup |
| `scheduler.autoPrune` | `SCHEDULER_AUTO_PRUNE` | `true` | Perlu restart, baca-saja di UI; mengontrol apakah tugas lama dari scope yang tidak terdaftar diarsipkan saat startup |

Saat memperbarui `retentionDays` atau `maxOccurrencesPerSchedule` (atau meneruskan `restore: true` untuk mengembalikan default) melalui tab **Configuration** atau `PATCH /api/scheduler/config`, Anda wajib menyertakan nomor revisi yang dibaca dari `settings.revision` pada `GET /api/scheduler/schedules`. Konflik konkuren mengembalikan `409 CONFIG_REVISION_CONFLICT`.

### Halaman admin, batas izin, dan kustomisasi kode sumber

Plugin klien secara otomatis mendaftarkan **System settings › Automation › Schedules** (`/settings/automation/schedules`, ID rute `@nocobase/app-plugin-scheduler:schedules`) dengan tiga tab: **Tasks**, **Runs**, dan **Configuration**:

- **Izin halaman**: `page:settings.schedules/access` (`pageAccess('settings.schedules')`).
- **Izin aksi API (independen satu sama lain, ditegakkan sebelum validasi parameter)**:
  - `scheduler.schedules/read`: mengkueri daftar jadwal dan riwayat eksekusi (mengembalikan `403 SCHEDULE_ACCESS_REQUIRED` bila tidak dimiliki);
  - `scheduler.schedules/manage` (`risk: 'high'`): mengaktifkan/menonaktifkan, memicu secara manual, menjalankan ulang eksekusi, dan memperbarui pengaturan retensi (mengembalikan `403 SCHEDULE_MANAGE_REQUIRED` bila tidak dimiliki).
- **Mengkustomisasi halaman dan rute**: Ganti `@nocobase/app-plugin-scheduler:schedules` melalui `routeComponentOverrides`, atau jalankan `pnpm nocobase plugin eject scheduler --list` untuk melakukan eject halaman klien `schedules` serta seluruh 9 unit rute server (lihat [Kustomisasi kode sumber](../../plugins/delivery/source-customization.md)).

## Lanjutan: Tata kelola terdistribusi dan pengaman operasional

### Lease tumpang tindih lintas instans dan batas eksekusi

- **Lease 60 detik + heartbeat 20 detik**: Untuk jadwal `overlap: 'skip'` (default), setiap pemicuan terlebih dahulu mengklaim `schedule_definitions.activeLeaseToken` secara atomik melalui pembaruan bersyarat (sambil memverifikasi `enabled = true`) dan memperbarui lease setiap 20 detik saat berjalan. Jika instans lain sedang menjalankan jadwal tersebut atau jadwal sedang dijeda, eksekusi dilewati secara bersih dan memancarkan `ScheduleSkipped`. Jika pemegang lease mengalami crash dan melewatkan perpanjangan melebihi 60 detik, instans berikutnya mengambil alih dan menandai eksekusi sebelumnya sebagai `interrupted` (`reason: 'lease-expired'`); penulisan status yang terlambat dari instans yang sudah kedaluwarsa ditahan oleh pemeriksaan token lease bersyarat.
- **Semantik konkurensi dan percobaan ulang**: `overlap: 'allow'` menggunakan lease per kejadian untuk mengizinkan eksekusi bersamaan. Ketika backend melakukan percobaan ulang (`attempts > 1`), ia menggunakan ulang `jobId` yang sama dan memperbarui rekaman kejadian dengan nilai `attempt` yang bertambah. Lease terdistribusi tidak menggantikan idempotensi bisnis; tetap lindungi penulisan menggunakan `context.jobId`.
- **Perhitungan `limit`**: Hanya pemicuan terjadwal (`trigger: 'scheduled'`) yang mengurangi `options.limit`; pemicuan manual oleh administrator tidak mengurangi batas yang tersisa.

### Sinkronisasi otomatis, pengarsipan, dan kehati-hatian saat rolling upgrade

Selama startup, `SchedulerProvider` memasang governor ke layanan penjadwalan internal framework dan memelihara tabel `schedule_definitions` serta `schedule_occurrences` secara otomatis:

- **Keamanan fail-closed**: Sebelum membaca atau menulis `schedule_definitions`, governor mencoba ulang hingga 3 kali. Jika basis data tidak dapat dijangkau, ia melempar `SchedulerUnavailableError`, tidak menulis maupun menjalankan tugas terlihat, sehingga jadwal yang dijeda oleh administrator tidak pernah aktif kembali secara tidak sengaja.
- **Status pengarsipan otomatis**: Jika tugas yang sebelumnya terlihat di suatu `scope` dihapus `meta.visibility`-nya dari kode, tugas tersebut diarsipkan sebagai `definition_hidden` (sementara aturan dasarnya tetap berjalan). Jika tugas dihapus sepenuhnya dari kode, tugas diarsipkan sebagai `definition_removed` dan aturan persisten backend-nya dihapus secara otomatis.
- **Nonaktifkan `autoPrune` selama rolling upgrade**: `scheduler.autoPrune` bernilai default `true`. Begitu startup siap, fitur ini mengarsipkan scope yang ditinggalkan plugin yang dilepas (`plugin_removed`) dan membuka executor `{ consume: false }` untuk membersihkan aturan yatim. **Selama rilis canary multi-versi atau deployment node heterogen, selalu setel `SCHEDULER_AUTO_PRUNE=false`** agar node versi lama atau node subset tidak salah mengarsipkan jadwal milik node lain; aktifkan kembali setelah seluruh klaster seragam.

### Penyensoran ringkasan dan pembersihan otomatis harian

- **Penyensoran otomatis dan pemotongan ukuran**: Nilai `reason` kegagalan diringkas menjadi satu baris, dibersihkan dari `Bearer` / `Basic` / `password=` / `token:` dan kredensial URL, lalu dipotong hingga **255 karakter**. Nilai `resultSummary` yang dikembalikan `execute` secara rekursif menyamarkan bidang yang namanya memuat istilah semantik seperti `password`, `passwd`, `secret`, `token`, `key`, `authorization`, atau `cookie` menjadi `'[redacted]'` (kedalaman maksimum 8, maksimal 100 item array, maksimal **16.384 byte UTF-8** JSON, diganti dengan `{ truncated: true, bytes, limit }` bila melebihi).
- **Pembersihan otomatis harian**: Tugas sistem bawaan `prune-occurrences` (berjalan setiap hari pukul `04:00` UTC) menutup kejadian `running` basi dengan lease kedaluwarsa serta pemicuan manual `pending` yang belum dimulai lebih dari 24 jam (`never-started`), menghapus rekaman selesai yang lebih lama dari `retentionDays`, dan memangkas kelebihan riwayat per jadwal melebihi `maxOccurrencesPerSchedule` (rekaman `failed` dan `interrupted` dalam jendela retensi dipertahankan sebagai prioritas).

## Referensi: API manajemen HTTP dan probe kesiapan klaster

Semua endpoint manajemen mengembalikan `Cache-Control: private, no-store`, dan semua endpoint tulis mencatat log audit:

| Aksi | Endpoint (`operationId`) | Izin yang diperlukan |
| --- | --- | --- |
| Daftar jadwal dan ringkasan | `GET /api/scheduler/schedules` (`schedulerListSchedules`) | `read` |
| Detail jadwal dan 3 eksekusi terjadwal berikutnya | `GET /api/scheduler/schedules/:scheduleId` (`schedulerGetSchedule`) | `read` |
| Riwayat eksekusi per jadwal (paginasi kursor) | `GET /api/scheduler/schedules/:scheduleId/occurrences` (`schedulerListOccurrences`) | `read` |
| Riwayat eksekusi seluruh aplikasi | `GET /api/scheduler/occurrences` (`schedulerListAllOccurrences`) | `read` |
| Aktifkan / nonaktifkan jadwal | `POST /api/scheduler/schedules/:scheduleId/enable`, `.../disable` (`schedulerEnableSchedule` / `schedulerDisableSchedule`) | `manage` |
| Picu segera | `POST /api/scheduler/schedules/:scheduleId/run` (`schedulerRunSchedule`) | `manage` |
| Coba ulang kejadian gagal atau terputus | `POST /api/scheduler/occurrences/:occurrenceId/retry` (`schedulerRetryOccurrence`) | `manage` |
| Perbarui konfigurasi retensi | `PATCH /api/scheduler/config` (`schedulerUpdateConfig`) | `manage` |

- **Kode kesalahan domain umum**: `400 SCHEDULE_INACTIVE` / `INVALID_SETTINGS`, `403 SCHEDULE_OPERATION_DISABLED`, `404 SCHEDULE_NOT_FOUND` / `OCCURRENCE_NOT_FOUND`, `409 SCHEDULE_ALREADY_RUNNING` / `OCCURRENCE_NOT_RETRYABLE` / `CONFIG_REVISION_CONFLICT`, `503 SCHEDULER_UNAVAILABLE`.
- **Probe kesiapan klaster**: Untuk memeriksa konektivitas backend penjadwalan, resolusi `schedulerReadinessToken` dari `@nocobase/app-plugin-scheduler/server` dan panggil `await readiness.probe()` (batas waktu 3 detik), yang mengembalikan `{ status: 'reachable' | 'unreachable' | 'unverified', evidence, configuration, adapter, multiInstance, checkedAt }`.

> [!NOTE]
> **Catatan migrasi API lama**: `schedulerServiceToken`, `registerTarget()`, dan `defineSchedule()` dari `@nocobase/app-plugin-scheduler/server/tokens`, serta `pnpm nocobase scheduler sync`, telah usang (deprecated). Daftarkan seluruh tugas berkala baru melalui `jobExecutorServiceToken.getScheduleExecutor(scope).addJob({ ..., meta })`.

## Dokumentasi terkait

- [Tugas latar belakang](jobs.md): Tugas sekali jalan (`JobExecutor`), opsi aturan `ScheduleExecutor`, worker thread, backend Redis, dan pengujian unit
- [Tugas terjadwal](../../../manual/foundation/schedules.md): Panduan administrator untuk melihat, mengaktifkan/menonaktifkan, dan menjalankan tugas terjadwal secara manual di UI
- [Kustomisasi kode sumber](../../plugins/delivery/source-customization.md): Melakukan eject halaman admin jadwal dan rute server untuk kustomisasi kode sumber
- [Token layanan](../../reference/service-tokens.md): Referensi cepat jalur impor token layanan inti dan plugin
- [Pengujian](../testing.md): Lingkungan pengujian terisolasi dan penataan pengujian integrasi aplikasi
