---
title: Triển khai với Kubernetes và Helm
metaDescription: "Triển khai NocoBase 3 Enterprise đa replica trên Kubernetes: quản lý namespace, ConfigMap, Secret và lưu trữ dùng chung, chạy Job migration tuần tự, cấu hình Deployment, readiness probe và Ingress, xử lý rolling upgrade và rollback, và tùy chọn đóng gói thành Helm Chart."
---

Khi tổ chức của bạn đang vận hành Kubernetes và cần tính sẵn sàng cao trên nhiều node, tự động khôi phục pod và quy trình phát hành chuẩn hóa, hãy triển khai image NocoBase 3 đã [chuẩn hóa cho môi trường cụm](overview.md) dưới dạng Deployment đa replica — và tùy chọn đóng gói các manifest đã kiểm chứng thành Helm Chart để tái sử dụng cho nhiều môi trường.

## Điều kiện tiên quyết và cấu trúc thư mục

Xác nhận `kubectl` đang trỏ đúng cụm, đồng thời kiểm tra kiến trúc CPU của node, các IngressClass hiện có và (nếu dùng ổ đĩa chia sẻ) StorageClass:

```bash
kubectl config current-context
kubectl get nodes -L kubernetes.io/arch
kubectl get ingressclass
kubectl get storageclass
```

Kiểm tra đủ bốn điều kiện sau trước khi áp dụng manifest:

- **Image đã chuẩn hóa cho cụm**: Được build đúng kiến trúc CPU của cụm, đã cấu hình cơ sở dữ liệu dùng chung, Redis (và RabbitMQ nếu cần) cùng các plugin phân tán bản Enterprise theo [Tổng quan triển khai cụm](overview.md) và đã đẩy lên registry của bạn.
- **Lưu trữ tệp dùng chung**: Khuyên dùng lưu trữ đối tượng (như S3 hoặc Alibaba Cloud OSS). Nếu dùng hệ thống tệp, cần chuẩn bị StorageClass hỗ trợ `ReadWriteMany` (RWX) (như NFS, CephFS hoặc dịch vụ file storage đám mây).
- **Ingress và TLS**: Đã cài đặt Ingress Controller trong cụm cùng tên miền và chứng chỉ TLS của bạn.
- **Thư mục manifest riêng biệt**: Gom toàn bộ manifest Kubernetes vào một thư mục làm việc và loại trừ `secrets.env` trong `.gitignore` để thông tin bí mật không bao giờ lọt lên Git:

```text
my-app-k8s/
├── .gitignore       # Loại trừ secrets.env và các tệp bí mật cục bộ khác
├── configmap.yml    # Chứa config.yaml không nhạy cảm
├── secrets.env      # Mật khẩu cơ sở dữ liệu, khóa chính, v.v. (không bao giờ commit)
├── files-pvc.yml    # PVC RWX dùng chung (bỏ qua nếu dùng lưu trữ đối tượng)
├── db-job.yml       # Job chạy migration cơ sở dữ liệu độc lập
├── app.yml          # Deployment và Service của ứng dụng
└── ingress.yml      # Tên miền, TLS và định tuyến Ingress
```

Các ví dụ bên dưới sử dụng namespace `my-app`, image `registry.example.com/team/my-app:1` và URL `https://apps.example.com/main/`. Hãy thay các phần giữ chỗ trong ngoặc nhọn `<…>` bằng giá trị thực tế.

## Triển khai bằng coding agent

Nếu agent cục bộ của bạn truy cập được kho mã nguồn ứng dụng và có quyền chạy `kubectl` tới cụm, hãy bắt đầu bằng việc yêu cầu agent kiểm tra dự án và sinh sẵn bộ manifest để bạn duyệt trước (truyền mật khẩu, khóa và token registry qua tệp cục bộ hoặc Secret có sẵn trên cụm thay vì ghi vào prompt):

```prompt
Hãy tạo bộ cấu hình triển khai Kubernetes 2 replica cho dự án này trong một thư mục triển khai cục bộ riêng, kèm tệp README hướng dẫn các bước triển khai, nâng cấp, sao lưu, rollback và kiểm chứng có thể tái sử dụng.
Kiểm tra cấu hình và các gói phụ thuộc hiện tại trước, xác nhận lại với tôi về namespace, image registry, cơ sở dữ liệu dùng chung, Redis, lưu trữ tệp và tên miền; đảm bảo migration cơ sở dữ liệu chạy trong một Job riêng trước khi rollout các replica, và nạp toàn bộ thông tin bí mật qua Kubernetes Secrets.
Sinh trước các tệp để tôi duyệt và chưa tác động lên cụm.
```

Sau khi duyệt xong, bạn có thể yêu cầu agent chạy Job migration, triển khai các replica, kiểm tra hoạt động liên pod (bao gồm việc xóa thử một Pod để xác minh khả năng tự phục hồi và bảo toàn dữ liệu), và tùy chọn chuyển bộ manifest đã kiểm chứng thành Helm Chart.

## Thiết lập namespace, cấu hình và lưu trữ dùng chung

### Namespace và thông tin đăng nhập registry riêng

```bash
mkdir -p "$HOME/my-app-k8s" && cd "$HOME/my-app-k8s"
printf "secrets.env\n" > .gitignore

kubectl create namespace my-app
kubectl -n my-app create secret docker-registry registry-pull \
  --docker-server='<registry-host>' \
  --docker-username='<registry-user>' \
  --docker-password='<registry-token>'
```

### ConfigMap không nhạy cảm và biến môi trường trong Secret

Tạo `configmap.yml` chứa các thiết lập không nhạy cảm. Tắt tự động chạy migration và seed (`migrations.autoRun: false`, `seeds.autoRun: false`) trên mọi kết nối cơ sở dữ liệu được quản lý, đồng thời bổ sung cấu hình cơ sở dữ liệu và Redis dùng chung (nếu dùng RWX PVC ở bước dưới, đặt đường dẫn đĩa cục bộ là `/app/files`):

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
    # Gộp cấu hình không nhạy cảm cho database (autoRun: false), caching/jobs/queue/realtime/concurrency và drive tại đây
```

```bash
kubectl apply -f configmap.yml
```

Tạo tệp `secrets.env` cục bộ (mỗi dòng dạng `KEY=VALUE`, không dùng `export` hay dấu ngoặc kép; với ứng dụng đang chạy cần giữ nguyên các phiên bản `SECRETS_KEYS` hiện có) rồi áp dụng thành Secret:

```text title="secrets.env"
DB_PASSWORD=<database-password>
SECRETS_KEYS=<key-version>:<key-value>
INITIAL_ADMIN_PASSWORD=<initial-admin-password>
```

```bash
kubectl -n my-app create secret generic my-app-secrets \
  --from-env-file=secrets.env --dry-run=client -o yaml | kubectl apply -f -
```

### Lưu trữ tệp dùng chung (lưu trữ đối tượng hoặc RWX PVC)

Bỏ qua bước này nếu toàn bộ tệp nghiệp vụ nằm trên S3, OSS hoặc dịch vụ lưu trữ đối tượng khác, đồng thời gỡ volume và volumeMount `files` khỏi `db-job.yml` và `app.yml`. Ngược lại, hãy tạo một RWX PVC:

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

## Job migration, Deployment và Ingress

### Job chạy migration cơ sở dữ liệu độc lập

Tạo `db-job.yml` sử dụng chính xác cùng image, ConfigMap và Secret (`backoffLimit: 0` giúp tránh việc tự động chạy lại khi migration gặp lỗi):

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

Chạy Job và **chờ đến khi đạt trạng thái `Complete` trước khi triển khai Deployment**:

```bash
kubectl create -f db-job.yml
kubectl -n my-app wait --for=condition=complete job/my-app-db --timeout=600s
kubectl -n my-app logs job/my-app-db
```

### Deployment đa replica, readiness probe và dừng pod an toàn

Tạo `app.yml` với hai replica và `readinessProbe` trỏ tới `/main/api/healthz` (cập nhật đường dẫn nếu base path của bạn khác). `NOCOBASE_STRICT_STARTUP=true` giúp báo lỗi sớm ngay khi cấu hình khởi động sai, còn `terminationGracePeriodSeconds: 60` cho pod đủ thời gian xử lý nốt yêu cầu đang dở và trả lại Snowflake worker ID gọn gàng:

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

### Ingress, HTTPS và WebSocket

Tạo TLS Secret và áp dụng `ingress.yml`, nhớ giữ nguyên tiền tố đường dẫn `/main` mà không viết lại thành `/`, đồng thời cấu hình nâng cấp WebSocket, giới hạn dung lượng tải lên và timeout proxy theo Ingress Controller bạn đang dùng (xem [Reverse proxy và HTTPS](../deployment/reverse-proxy.md)):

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

Sau khi hoàn tất [danh sách kiểm tra nghiệm thu trên hai instance](overview.md#two-instance-acceptance-checklist), hãy thử xóa một Pod trên môi trường staging (`kubectl -n my-app delete pod '<pod-name>'`) và xác minh Deployment tự động tạo Pod thay thế trong khi dữ liệu và tệp đã tải lên vẫn nguyên vẹn.

## Mở rộng quy mô, rolling upgrade và rollback

- **Mở rộng số replica**: Chạy `kubectl -n my-app scale deployment/my-app --replicas=4` và cập nhật lại `spec.replicas` trong `app.yml` (hoặc manifest HPA / GitOps của bạn).
- **Rolling upgrade tuần tự**: Giữ cho các thay đổi lược đồ cơ sở dữ liệu tương thích ngược để các pod cũ vẫn phục vụ bình thường trong lúc chạy migration. Sao lưu cơ sở dữ liệu, tệp và manifest trước, xác nhận Job `my-app-db` trước đó đã kết thúc hẳn, sau đó áp dụng theo đúng thứ tự: cập nhật ConfigMap/Secret nếu có → xóa Job cũ và chạy `db-job.yml` với image mới đến khi `Complete` → cập nhật image trong `app.yml` để rollout các pod. Nếu chỉ thay đổi ConfigMap hoặc Secret, chạy `kubectl -n my-app rollout restart deployment/my-app`.
- **Rollback**: Lệnh `kubectl -n my-app rollout undo deployment/my-app --to-revision='<revision>'` chỉ hoàn nguyên mẫu Pod — nó **không hoàn tác ConfigMap, Secret, migration cơ sở dữ liệu đã chạy hay dữ liệu PVC**. Hãy xác nhận image đích tương thích với lược đồ hiện tại, khôi phục cấu hình tương ứng từ bản sao lưu khi cần, và chạy rollout restart nếu chỉ thay đổi cấu hình.

## Đóng gói thành Helm Chart (tùy chọn)

Khi cần tái sử dụng cấu hình triển khai này cho các môi trường staging, tiền production và production, hãy đóng gói các manifest đã kiểm chứng thành Helm Chart (Helm 3+):

- **Ranh giới quản lý**: Để Helm quản lý `Deployment`, `Service`, `Ingress` và `Job` migration chạy trước khi nâng cấp. Giữ namespace, `ConfigMap`, `Secret`, `imagePullSecrets` và `PVC` dùng chung ở bên ngoài Helm — **tuyệt đối không đặt mật khẩu hay khóa vào `values.yaml` hoặc tham số `--set`**.
- **Hook migration trước khi nâng cấp**: Gắn annotation `helm.sh/hook: pre-install,pre-upgrade` và `helm.sh/hook-delete-policy: before-hook-creation` vào `templates/db-job.yaml` để Helm hoàn tất migration trước khi rollout pod. Luôn kiểm tra chắc chắn Job trước đó và Pod của nó đã kết thúc hẳn trước khi chạy đợt nâng cấp mới.
- **Kích hoạt rollout khi đổi cấu hình**: Thêm `nocobase.com/config-revision: {{ .Values.configRevision | quote }}` vào annotation của mẫu Pod và tăng giá trị `configRevision` mỗi khi thay đổi ConfigMap hoặc Secret bên ngoài.
- **Kiểm tra, tiếp quản và nâng cấp**: Kiểm tra cục bộ bằng `helm lint charts/my-app -f values-prod.yaml --strict` và `helm template`, rồi triển khai bằng `helm upgrade --install my-app charts/my-app -n my-app -f values-prod.yaml --wait --timeout 10m`. Khi tiếp quản các tài nguyên tạo thủ công trước đó, cần gắn nhãn `app.kubernetes.io/managed-by=Helm` cùng các annotation `meta.helm.sh/release-name` / `meta.helm.sh/release-namespace` trước khi chạy `helm upgrade`.

## Các sự cố triển khai thường gặp

| Hiện tượng | Hạng mục cần kiểm tra |
| --- | --- |
| `ImagePullBackOff` | Kiểm tra tên image, tag, kiến trúc CPU (`amd64` / `arm64`), kết nối tới registry và `imagePullSecrets` trong cùng namespace |
| PVC hoặc Pod bị kẹt ở trạng thái `Pending` | Xem sự kiện bằng `kubectl describe` để kiểm tra RWX StorageClass, chế độ gắn kết volume và tài nguyên node |
| `EACCES` / `permission denied` | Kiểm tra người dùng container (mặc định UID/GID `1000`) và quyền ghi của `fsGroup: 1000` trên vùng lưu trữ được mount, hoặc điều chỉnh phân quyền trên backend lưu trữ |
| Job migration thất bại hoặc quá thời gian chờ | Xem `kubectl logs job/my-app-db` và sự kiện Pod; hết thời gian chờ không làm dừng Job đang chạy — không gửi lại Job hoặc rollout pod cho đến khi xử lý xong |
| `CrashLoopBackOff` / `OOMKilled` | Chạy `kubectl logs <pod> --previous` để kiểm tra lỗi cấu hình, đường dẫn probe hoặc giới hạn bộ nhớ |
| Ingress báo 404 / 502 hoặc lặp chuyển hướng | Kiểm tra `IngressClass`, cổng Service, TLS, DNS và `app.publicOrigin`, đảm bảo giữ nguyên tiền tố `/main` và chuyển tiếp được WebSocket |

## Tài liệu liên quan

- Kiểm tra mức độ sẵn sàng cụm, lựa chọn backend phân tán và nghiệm thu hai instance: [Tổng quan triển khai cụm](overview.md)
- Chạy đa instance trên máy chủ Linux truyền thống: [PM2 cluster và Docker Compose](pm2-and-docker.md)
- Các lớp cấu hình, biến môi trường và khóa chính: [Cấu hình ứng dụng](../configuration.md)
- Header reverse proxy, HTTPS và WebSocket: [Reverse proxy và HTTPS](../deployment/reverse-proxy.md)
- Tài liệu Kubernetes chuyên sâu cho lập trình viên: [Phát triển › Triển khai với Kubernetes](../../../core/deployment/deploy-with-kubernetes.md)
