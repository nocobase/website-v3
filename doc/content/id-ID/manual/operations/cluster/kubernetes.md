---
title: Deployment Kubernetes dan Helm
metaDescription: "Deploy NocoBase 3 Enterprise multi-replika di Kubernetes: kelola namespace, ConfigMap, Secret, dan penyimpanan bersama, jalankan Job migrasi secara berurutan, konfigurasikan Deployment, readiness probe, dan Ingress, tangani rolling upgrade dan rollback, serta kemas sebagai Helm Chart secara opsional."
---

Jika organisasi Anda menjalankan Kubernetes dan membutuhkan ketersediaan tinggi lintas node, pemulihan pod otomatis, serta rilis yang terstandarisasi, Anda dapat men-deploy image NocoBase 3 yang sudah [disesuaikan untuk klaster](overview.md) sebagai Deployment multi-replika—dan secara opsional mengemas manifest yang telah terverifikasi menjadi Helm Chart untuk dipakai ulang di berbagai lingkungan.

## Prasyarat dan struktur direktori

Pastikan `kubectl` mengarah ke klaster yang tepat, lalu periksa arsitektur node, IngressClass yang tersedia, dan (jika memakai volume bersama) StorageClass:

```bash
kubectl config current-context
kubectl get nodes -L kubernetes.io/arch
kubectl get ingressclass
kubectl get storageclass
```

Pastikan empat prasyarat berikut terpenuhi sebelum menerapkan manifest:

- **Image yang disesuaikan untuk klaster**: Dibangun sesuai arsitektur CPU klaster dengan basis data bersama, Redis (dan RabbitMQ jika diperlukan), serta plugin terdistribusi Enterprise yang terkonfigurasi sesuai [Ringkasan deployment klaster](overview.md), lalu diunggah ke registry Anda.
- **Penyimpanan berkas bersama**: Penyimpanan objek (seperti S3 atau Alibaba Cloud OSS) sangat disarankan. Jika menggunakan sistem berkas, sediakan StorageClass bertipe `ReadWriteMany` (RWX) seperti NFS, CephFS, atau penyimpanan berkas cloud.
- **Ingress dan TLS**: Ingress Controller sudah terpasang di klaster beserta domain dan sertifikat TLS Anda.
- **Direktori manifest khusus**: Simpan seluruh manifest Kubernetes dalam satu direktori kerja dan kecualikan `secrets.env` di `.gitignore` agar secret tidak pernah masuk ke Git:

```text
my-app-k8s/
├── .gitignore       # Mengecualikan secrets.env dan berkas secret lokal lainnya
├── configmap.yml    # Berisi config.yaml non-sensitif
├── secrets.env      # Kata sandi basis data, kunci utama, dll. (jangan pernah di-commit)
├── files-pvc.yml    # PVC RWX bersama (lewati jika menggunakan penyimpanan objek)
├── db-job.yml       # Job migrasi basis data terpisah
├── app.yml          # Deployment dan Service aplikasi
└── ingress.yml      # Hostname, TLS, dan perutean ingress
```

Contoh di bawah menggunakan namespace `my-app`, image `registry.example.com/team/my-app:1`, dan URL `https://apps.example.com/main/`. Ganti placeholder di dalam tanda kurung sudut `<…>` dengan nilai aktual Anda.

## Deploy dengan agen coding

Jika agen lokal Anda memiliki akses ke repositori aplikasi dan akses `kubectl` ke klaster, mulailah dengan memintanya memeriksa proyek dan membuat manifest untuk ditinjau terlebih dahulu (berikan kata sandi, kunci, dan token registry melalui berkas lokal atau Kubernetes Secret yang sudah ada, bukan di dalam prompt):

```prompt
Buat konfigurasi deployment Kubernetes dua replika untuk proyek ini di direktori deployment lokal khusus, lengkap dengan README berisi langkah deploy, upgrade, backup, rollback, dan verifikasi yang dapat dipakai ulang.
Periksa konfigurasi dan dependensi kami saat ini terlebih dahulu, konfirmasi namespace, image registry, basis data bersama, Redis, penyimpanan berkas, dan domain bersama saya, pastikan migrasi basis data berjalan di Job terpisah sebelum replika dirilis, dan suntikkan semua secret melalui Kubernetes Secrets.
Buat berkasnya terlebih dahulu untuk saya tinjau tanpa memodifikasi klaster.
```

Setelah ditinjau, minta agen menjalankan Job migrasi, merilis replika, memverifikasi perilaku lintas pod (termasuk menghapus satu Pod untuk memastikan pemulihan dan ketahanan data), serta secara opsional mengonversi manifest yang sudah terverifikasi menjadi Helm Chart.

## Menyiapkan namespace, konfigurasi, dan penyimpanan bersama

### Namespace dan kredensial registry privat

```bash
mkdir -p "$HOME/my-app-k8s" && cd "$HOME/my-app-k8s"
printf "secrets.env\n" > .gitignore

kubectl create namespace my-app
kubectl -n my-app create secret docker-registry registry-pull \
  --docker-server='<registry-host>' \
  --docker-username='<registry-user>' \
  --docker-password='<registry-token>'
```

### ConfigMap non-sensitif dan variabel lingkungan Secret

Buat `configmap.yml` berisi pengaturan non-sensitif. Nonaktifkan migrasi dan seed otomatis (`migrations.autoRun: false`, `seeds.autoRun: false`) pada setiap koneksi basis data yang dikelola, lalu tambahkan pengaturan basis data bersama dan Redis Anda (jika menggunakan PVC RWX di bawah, arahkan path disk lokal ke `/app/files`):

```yaml title="configmap.yml"
apiVersion: v1
kind: ConfigMap
metadata:
  name: my-app-config
  namespace: my-app
data:
  config.yaml: |
    server:
      host: 0.0.0.0
      port: 13000
    app:
      publicOrigin: https://apps.example.com
      sampleData: false
    # Gabungkan pengaturan non-sensitif untuk database (autoRun: false), caching/jobs/queue/realtime/concurrency, dan drive di sini
```

```bash
kubectl apply -f configmap.yml
```

Buat `secrets.env` secara lokal (format `KEY=VALUE` per baris, tanpa `export` atau tanda kutip; pertahankan versi `SECRETS_KEYS` yang sudah ada untuk aplikasi eksisting) lalu terapkan sebagai Secret:

```text title="secrets.env"
DB_PASSWORD=<database-password>
SECRETS_KEYS=<key-version>:<key-value>
INITIAL_ADMIN_PASSWORD=<initial-admin-password>
```

```bash
kubectl -n my-app create secret generic my-app-secrets \
  --from-env-file=secrets.env --dry-run=client -o yaml | kubectl apply -f -
```

### Penyimpanan berkas bersama (penyimpanan objek atau PVC RWX)

Lewati langkah ini jika semua berkas bisnis disimpan di S3, OSS, atau penyimpanan objek lain, lalu hapus volume dan volumeMount `files` dari `db-job.yml` dan `app.yml`. Jika tidak, buat PVC RWX:

```yaml title="files-pvc.yml"
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: my-app-files
  namespace: my-app
spec:
  accessModes:
    - ReadWriteMany
  storageClassName: "<rwx-storage-class>"
  resources:
    requests:
      storage: 10Gi
```

```bash
kubectl apply -f files-pvc.yml
kubectl -n my-app get pvc my-app-files
```

## Job migrasi, Deployment, dan Ingress

### Job migrasi basis data terpisah

Buat `db-job.yml` menggunakan image, ConfigMap, dan Secret yang persis sama (`backoffLimit: 0` mencegah percobaan ulang otomatis jika migrasi gagal):

```yaml title="db-job.yml"
apiVersion: batch/v1
kind: Job
metadata:
  name: my-app-db
  namespace: my-app
spec:
  backoffLimit: 0
  template:
    spec:
      restartPolicy: Never
      imagePullSecrets:
        - name: registry-pull
      securityContext:
        fsGroup: 1000
      containers:
        - name: migrate
          image: registry.example.com/team/my-app:1
          command: ["node", "dist/cli/index.js"]
          args: ["db", "apply", "--connection", "main"]
          envFrom:
            - secretRef:
                name: my-app-secrets
          env:
            - name: APP_CONFIG_FILE
              value: /run/nocobase/config.yaml
          volumeMounts:
            - name: config
              mountPath: /run/nocobase
              readOnly: true
            - name: files
              mountPath: /app/files
      volumes:
        - name: config
          configMap:
            name: my-app-config
        - name: files
          persistentVolumeClaim:
            claimName: my-app-files
```

Jalankan Job dan **tunggu sampai statusnya mencapai `Complete` sebelum merilis Deployment**:

```bash
kubectl create -f db-job.yml
kubectl -n my-app wait --for=condition=complete job/my-app-db --timeout=600s
kubectl -n my-app logs job/my-app-db
```

### Deployment multi-replika, readiness probe, dan graceful shutdown

Buat `app.yml` dengan dua replika dan `readinessProbe` yang mengarah ke `/main/api/healthz` (sesuaikan jika base path Anda berbeda). `NOCOBASE_STRICT_STARTUP=true` akan gagal cepat jika ada kesalahan konfigurasi saat startup, dan `terminationGracePeriodSeconds: 60` memberi waktu bagi pod untuk menuntaskan permintaan aktif serta mengembalikan Snowflake worker ID secara bersih:

```yaml title="app.yml"
apiVersion: apps/v1
kind: Deployment
metadata:
  name: my-app
  namespace: my-app
spec:
  replicas: 2
  selector:
    matchLabels:
      app: my-app
  template:
    metadata:
      labels:
        app: my-app
    spec:
      terminationGracePeriodSeconds: 60
      imagePullSecrets:
        - name: registry-pull
      securityContext:
        fsGroup: 1000
      containers:
        - name: app
          image: registry.example.com/team/my-app:1
          ports:
            - name: http
              containerPort: 13000
          envFrom:
            - secretRef:
                name: my-app-secrets
          env:
            - name: NOCOBASE_STRICT_STARTUP
              value: "true"
            - name: APP_CONFIG_FILE
              value: /run/nocobase/config.yaml
          readinessProbe:
            httpGet:
              path: /main/api/healthz
              port: http
          volumeMounts:
            - name: config
              mountPath: /run/nocobase
              readOnly: true
            - name: files
              mountPath: /app/files
      volumes:
        - name: config
          configMap:
            name: my-app-config
        - name: files
          persistentVolumeClaim:
            claimName: my-app-files
---
apiVersion: v1
kind: Service
metadata:
  name: my-app
  namespace: my-app
spec:
  selector:
    app: my-app
  ports:
    - port: 13000
      targetPort: http
```

```bash
kubectl apply -f app.yml
kubectl -n my-app rollout status deployment/my-app --timeout=600s
kubectl -n my-app get pods -l app=my-app -o wide
```

### Ingress, HTTPS, dan WebSocket

Buat TLS Secret dan terapkan `ingress.yml`, pertahankan prefiks path `/main` tanpa menulis ulang ke `/`, serta konfigurasikan upgrade WebSocket, batas ukuran body unggahan, dan timeout proxy sesuai Ingress Controller Anda (lihat [Reverse proxy dan HTTPS](../deployment/reverse-proxy.md)):

```bash
kubectl -n my-app create secret tls my-app-tls \
  --cert='<tls-cert-chain-file>' \
  --key='<tls-private-key-file>'
```

```yaml title="ingress.yml"
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: my-app
  namespace: my-app
spec:
  ingressClassName: "<ingress-class-name>"
  tls:
    - hosts:
        - apps.example.com
      secretName: my-app-tls
  rules:
    - host: apps.example.com
      http:
        paths:
          - path: /main
            pathType: Prefix
            backend:
              service:
                name: my-app
                port:
                  number: 13000
```

```bash
kubectl apply -f ingress.yml
curl --fail https://apps.example.com/main/api/healthz
```

Setelah menyelesaikan [daftar periksa penerimaan dua instans](overview.md#two-instance-acceptance-checklist), hapus satu Pod di lingkungan staging (`kubectl -n my-app delete pod '<pod-name>'`) dan pastikan Deployment menggantinya secara otomatis sementara data dan berkas unggahan tetap utuh.

## Penskalaan, rolling upgrade, dan rollback

- **Menskalakan replika**: Jalankan `kubectl -n my-app scale deployment/my-app --replicas=4` lalu samakan nilai `spec.replicas` di `app.yml` (atau manifest HPA / GitOps Anda).
- **Rolling upgrade berurutan**: Pastikan perubahan skema basis data kompatibel ke belakang (backward-compatible) agar pod lama yang masih berjalan tetap bisa melayani permintaan selama jendela migrasi. Cadangkan basis data, berkas, dan manifest terlebih dahulu, pastikan Job `my-app-db` sebelumnya sudah benar-benar selesai, lalu terapkan perubahan secara berurutan: perbarui ConfigMap/Secret bila perlu → hapus Job lama dan jalankan `db-job.yml` dengan image baru hingga `Complete` → perbarui image di `app.yml` untuk merilis pod baru. Jika hanya ConfigMap atau Secret yang berubah, picu `kubectl -n my-app rollout restart deployment/my-app`.
- **Rollback**: Perintah `kubectl -n my-app rollout undo deployment/my-app --to-revision='<revision>'` hanya mengembalikan template Pod—**tidak membatalkan perubahan ConfigMap, Secret, migrasi basis data yang sudah berjalan, maupun data PVC**. Pastikan image target kompatibel dengan skema saat ini, pulihkan konfigurasi yang sesuai dari cadangan bila diperlukan, lalu jalankan rollout restart jika hanya konfigurasi yang berubah.

## Mengemas sebagai Helm Chart (opsional)

Jika Anda ingin menggunakan ulang deployment ini di staging, praproduksi, dan produksi, kemas manifest yang sudah terverifikasi ke dalam Helm Chart (Helm 3+):

- **Batas kepemilikan**: Biarkan Helm mengelola `Deployment`, `Service`, `Ingress`, dan `Job` migrasi pra-upgrade. Pertahankan namespace, `ConfigMap`, `Secret`, `imagePullSecrets`, serta `PVC` bersama agar dikelola secara eksternal—**jangan pernah meletakkan kata sandi atau kunci di `values.yaml` atau `--set`**.
- **Hook migrasi pra-upgrade**: Beri anotasi `helm.sh/hook: pre-install,pre-upgrade` dan `helm.sh/hook-delete-policy: before-hook-creation` pada `templates/db-job.yaml` agar Helm menuntaskan migrasi sebelum merilis pod. Selalu pastikan Job sebelumnya beserta Pod-nya sudah berhenti sebelum memulai upgrade baru.
- **Memicu rollout konfigurasi**: Tambahkan `nocobase.com/config-revision: {{ .Values.configRevision | quote }}` pada anotasi template Pod, lalu naikkan angka `configRevision` setiap kali nilai ConfigMap atau Secret eksternal berubah.
- **Linting, adopsi, dan upgrade**: Validasi secara lokal dengan `helm lint charts/my-app -f values-prod.yaml --strict` dan `helm template`, lalu deploy dengan `helm upgrade --install my-app charts/my-app -n my-app -f values-prod.yaml --wait --timeout 10m`. Saat mengadopsi resource manual yang sudah ada, tambahkan label `app.kubernetes.io/managed-by=Helm` beserta anotasi `meta.helm.sh/release-name` dan `meta.helm.sh/release-namespace` sebelum menjalankan `helm upgrade`.

## Masalah deployment yang sering ditemui

| Gejala | Yang perlu diperiksa |
| --- | --- |
| `ImagePullBackOff` | Periksa nama image, tag, arsitektur CPU (`amd64` / `arm64`), konektivitas registry, dan `imagePullSecrets` pada namespace yang sama |
| PVC atau Pod tertahan di `Pending` | Periksa event lewat `kubectl describe` untuk mengecek StorageClass RWX, mode binding volume, dan kapasitas sumber daya node |
| `EACCES` / `permission denied` | Periksa izin tulis pengguna kontainer (default UID/GID `1000`) dan `fsGroup: 1000` pada penyimpanan yang di-mount, atau sesuaikan izin di backend penyimpanan |
| Job migrasi gagal atau timeout | Periksa `kubectl logs job/my-app-db` dan event Pod; timeout tidak menghentikan Job yang masih berjalan—jangan kirim ulang atau rilis pod sebelum masalahnya tuntas |
| `CrashLoopBackOff` / `OOMKilled` | Jalankan `kubectl logs <pod> --previous` untuk mengecek kesalahan konfigurasi, path probe, atau batas memori |
| Ingress 404 / 502 atau redirect loop | Periksa `IngressClass`, port Service, TLS, DNS, dan `app.publicOrigin`; pastikan prefiks `/main` dipertahankan dan WebSocket diteruskan |

## Dokumentasi terkait

- Pemeriksaan kesiapan klaster, pemilihan backend terdistribusi, dan verifikasi dua instans: [Ringkasan deployment klaster](overview.md)
- Hosting multi-instans di server Linux konvensional: [Klaster PM2 dan Docker Compose](pm2-and-docker.md)
- Lapisan konfigurasi, variabel lingkungan, dan kunci utama: [Konfigurasi aplikasi](../configuration.md)
- Header reverse proxy, HTTPS, dan WebSocket: [Reverse proxy dan HTTPS](../deployment/reverse-proxy.md)
- Referensi Kubernetes untuk pengembang: [Develop › Deploy with Kubernetes](../../../core/deployment/deploy-with-kubernetes.md)
