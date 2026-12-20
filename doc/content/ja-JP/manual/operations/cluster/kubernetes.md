---
title: Kubernetes と Helm デプロイ
metaDescription: "Kubernetes クラスター上で NocoBase 3 Enterprise を複数レプリカ構成でデプロイします。Namespace、ConfigMap、Secret、共有ストレージ、直列マイグレーション Job、Deployment、Ingress、ローリング更新・ロールバック、Helm Chart 化を網羅します。"
minimumEdition: enterprise
---

Kubernetes クラスターを活用して複数ノードでの高可用性、Pod 自動復旧、標準化されたリリース運用を実現する場合は、[クラスター適応](index.md)を済ませた NocoBase 3 イメージを複数レプリカの Deployment として展開します。複数環境へ再利用する場合は Helm Chart として整理できます。

## クラスター事前準備とディレクトリ構成

管理端末から `kubectl` が対象クラスターを指していることを確認し、ノードアーキテクチャ、利用可能な IngressClass、（共有ボリューム利用時は）StorageClass を確認します。

```bash
kubectl config current-context
kubectl get nodes -L kubernetes.io/arch
kubectl get ingressclass
kubectl get storageclass
```

作業前に次の 4 点を準備します。

- **クラスター適応済みイメージ**：[クラスター構成概要](index.md)に従い共有 DB、Redis（必要時 RabbitMQ）、Enterprise 分散プラグインを組み込み、クラスターノードの CPU アーキテクチャに合わせてビルド・レジストリへプッシュ済みであること。
- **共有ファイルストレージ**：S3 や Alibaba Cloud OSS などのオブジェクトストレージを推奨します。ファイルシステムを使う場合は複数ノード同時読み書き（`ReadWriteMany`、RWX）対応の StorageClass（NFS、CephFS、クラウドファイルストレージ等）を用意します。
- **Ingress と TLS**：クラスターに Ingress Controller が導入され、ドメインと TLS 証明書が準備済みであること。
- **専用マニフェストディレクトリ**：マニフェストを 1 つの作業ディレクトリにまとめ、`secrets.env` を `.gitignore` に入れて Git へコミットしないようにします。

```text
my-app-k8s/
├── .gitignore       # secrets.env などの機密ファイルを除外
├── configmap.yml    # 非機密の config.yaml を内包
├── secrets.env      # DB パスワードやマスターキー等の環境変数（Git 管理外）
├── files-pvc.yml    # 共有ファイル PVC（オブジェクトストレージ利用時は不要）
├── db-job.yml       # 独立した DB マイグレーション Job
├── app.yml          # アプリ Deployment と Service
└── ingress.yml      # ドメイン、TLS、Ingress ルーティング
```

以下は Namespace `my-app`、イメージ `registry.example.com/team/my-app:1`、URL `https://apps.example.com/main/` の例です。`<…>` は実環境の値へ置き換えてください。

## 自然言語で Agent にマニフェスト作成とデプロイを依頼する

ローカルの開発 Agent がリポジトリと対象クラスターの `kubectl` にアクセスできる場合は、まず構成確認とマニフェスト生成を依頼してレビューします（パスワード、鍵、レジストリトークンはプロンプトへ書かず、ローカルファイルや既存 Secret から渡します）。

```prompt
現在のプロジェクト向けに Kubernetes の 2 レプリカデプロイ構成を作成し、ローカルのデプロイディレクトリへ保存してください。再利用できるデプロイ・アップグレード・バックアップ・ロールバック・検証手順をまとめた README も付けてください。
先に設定と依存サービスを確認し、Namespace、イメージレジストリ、共有 DB、Redis、ファイルストレージ方式、ドメインを私とすり合わせてください。DB マイグレーションは独立した Job で先行実行し、機密値はすべて Secret 経由で注入してください。
まずはファイル生成のみ行い、私の確認なしにクラスターへ適用しないでください。
```

レビュー完了後にマイグレーション Job 実行、複数レプリカ起動、Pod 削除からの自動復旧検証まで進めてもらい、必要に応じて Helm Chart 化を依頼できます。

## Namespace、設定、共有ストレージの準備

### Namespace とプライベートレジストリ認証

```bash
mkdir -p "$HOME/my-app-k8s" && cd "$HOME/my-app-k8s"
printf "secrets.env\n" > .gitignore

kubectl create namespace my-app
kubectl -n my-app create secret docker-registry registry-pull \
  --docker-server='<レジストリホスト>' \
  --docker-username='<レジストリユーザー>' \
  --docker-password='<アクセストークン>'
```

### ConfigMap の非機密設定と Secret 環境変数

非機密設定を収める `configmap.yml` を作成します。管理対象 DB 接続の自動マイグレーション・シード（`migrations.autoRun: false`、`seeds.autoRun: false`）を必ず無効にし、共有 DB・Redis などの非機密項目を記述します（RWX PVC を使う場合はローカルディスクパスを `/app/files` に合わせます）。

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
    # ここに database（autoRun: false）、caching/jobs/queue/realtime/concurrency、drive の非機密設定を追記
```

```bash
kubectl apply -f configmap.yml
```

ローカルに `secrets.env`（1 行 `変数名=値`、`export` や引用符なし。既存アプリは既存の `SECRETS_KEYS` バージョンを維持）を作成し、Secret を作成します。

```text title="secrets.env"
DB_PASSWORD=<データベースパスワード>
SECRETS_KEYS=<鍵バージョン>:<鍵の値>
INITIAL_ADMIN_PASSWORD=<初期管理者パスワード>
```

```bash
kubectl -n my-app create secret generic my-app-secrets \
  --from-env-file=secrets.env --dry-run=client -o yaml | kubectl apply -f -
```

### 共有ファイルストレージ（オブジェクトストレージまたは RWX PVC）

S3 や OSS などのオブジェクトストレージのみを使う場合は本節をスキップし、`db-job.yml` と `app.yml` から `files` ボリューム定義を削除してください。共有ファイルシステムを使う場合は RWX 対応 PVC を作成します。

```yaml title="files-pvc.yml"
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: my-app-files
  namespace: my-app
spec:
  accessModes:
    - ReadWriteMany
  storageClassName: "<RWX 対応 StorageClass 名>"
  resources:
    requests:
      storage: 10Gi
```

```bash
kubectl apply -f files-pvc.yml
kubectl -n my-app get pvc my-app-files
```

## マイグレーション Job、Deployment、Ingress

### 独立 Job によるデータベースマイグレーション

アプリと同一のイメージ、ConfigMap、Secret を使う `db-job.yml` を作成します（失敗時の自動再実行を防ぐため `backoffLimit: 0`）。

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

Job を実行し、**`Complete` になったことを確認してから Deployment を展開します**。

```bash
kubectl create -f db-job.yml
kubectl -n my-app wait --for=condition=complete job/my-app-db --timeout=600s
kubectl -n my-app logs job/my-app-db
```

### 複数レプリカの Deployment、ヘルスプローブ、グレースフル終了

2 レプリカの `app.yml` を作成します。`readinessProbe` は `/main/api/healthz` を確認します（ベースパスを変えた場合は同期）。`NOCOBASE_STRICT_STARTUP=true` で設定不備時に早期終了させ、`terminationGracePeriodSeconds: 60` でリクエスト処理完了と Snowflake workerId 返却の猶予を確保します。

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

### Ingress、HTTPS、WebSocket 設定

TLS Secret を作成して `ingress.yml` を適用します。転送時に `/main` プレフィックスを `/` へ書き換えずそのまま渡し、使用中の Ingress Controller の仕様に沿って WebSocket、アップロードサイズ上限、タイムアウトを構成します（[リバースプロキシと HTTPS](../deployment/reverse-proxy.md)参照）。

```bash
kubectl -n my-app create secret tls my-app-tls \
  --cert='<TLS 証明書チェーンファイル>' \
  --key='<TLS 秘密鍵ファイル>'
```

```yaml title="ingress.yml"
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: my-app
  namespace: my-app
spec:
  ingressClassName: "<IngressClass 名>"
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

[本番切り替え前の受け入れチェックリスト](index.md#本番切り替え前の受け入れチェックリスト)の確認に加え、ステージング環境で Pod を 1 つ削除（`kubectl -n my-app delete pod '<Pod 名>'`）し、自動再生成後もデータとアップロードファイルが維持されることを検証してください。

## スケール、ローリングアップグレード、ロールバック

- **レプリカ数変更**：`kubectl -n my-app scale deployment/my-app --replicas=4` を実行し、`app.yml` の `spec.replicas`（または HPA / GitOps 宣言）も合わせて更新します。
- **直列ローリングアップグレード**：スキーマ変更は後方互換を保ち、移行中も既存 Pod が動作し続けられるようにします。DB・ファイル・設定をバックアップし、前回の `my-app-db` Job が完全終了していることを確認したうえで、必要に応じて ConfigMap / Secret を更新 → 旧 Job を削除して新イメージの `db-job.yml` を `Complete` まで実行 → `app.yml` のイメージを更新してローリング置換します。ConfigMap / Secret のみ変更した場合は `kubectl -n my-app rollout restart deployment/my-app` で設定を再読み込みさせます。
- **ロールバック原則**：`kubectl -n my-app rollout undo deployment/my-app --to-revision='<リビジョン>'` が戻すのは Pod テンプレートのみで、**ConfigMap、Secret、適用済み DB マイグレーション、PVC データは戻りません**。戻すイメージが現在のスキーマと互換であることを確認し、必要なら設定もバックアップから復元してローリング再起動します。

## Helm Chart として整理する（任意）

ステージング・検証・本番へ同じ構成を横展開したい場合は、検証済みマニフェストを Helm Chart（Helm 3+）へまとめられます。

- **管理境界**：`Deployment`、`Service`、`Ingress`、リリース前フック付きマイグレーション `Job` を Helm 管理とし、Namespace、`ConfigMap`、`Secret`、`imagePullSecrets`、共有 `PVC` は外部リソースとして独立管理します。**パスワードや鍵を `values.yaml` や `--set` へ入れないでください**。
- **事前マイグレーションフック**：`templates/db-job.yaml` に `helm.sh/hook: pre-install,pre-upgrade` と `helm.sh/hook-delete-policy: before-hook-creation` を付け、DB 更新完了後にのみアプリ更新が進むようにします。実行前に前回 Job と Pod の終了を必ず確認してください。
- **設定変更によるローリング起動**：Pod テンプレートのアノテーションに `nocobase.com/config-revision: {{ .Values.configRevision | quote }}` を加え、外部 ConfigMap / Secret 更新時に値をインクリメントします。
- **検証・引き継ぎ・リリース**：`helm lint charts/my-app -f values-prod.yaml --strict` と `helm template` で事前確認したうえで `helm upgrade --install my-app charts/my-app -n my-app -f values-prod.yaml --wait --timeout 10m` を実行します。既存の手動デプロイを Helm へ引き継ぐ場合は、事前に `Deployment`、`Service`、`Ingress` へ `app.kubernetes.io/managed-by=Helm` ラベルと `meta.helm.sh/release-name` / `meta.helm.sh/release-namespace` アノテーションを付与します。

## よくあるデプロイトラブル

| 現象 | 確認と対処 |
| --- | --- |
| `ImagePullBackOff` | イメージ名、タグ、CPU アーキテクチャ（`amd64` / `arm64`）、レジストリ到達性、同一 Namespace の `imagePullSecrets` を確認 |
| PVC または Pod が `Pending` のまま | `kubectl describe` でイベントを確認し、RWX StorageClass、バインド方式、ノード余力を点検 |
| `EACCES` / `permission denied` | コンテナ実行ユーザー（既定 UID/GID `1000`）と `fsGroup: 1000` の書き込み権限、またはストレージ側の権限を確認 |
| マイグレーション Job の失敗・タイムアウト | `kubectl logs job/my-app-db` と Pod イベントを確認。タイムアウトしても Job は停止しないため、解決前に再投入や新 Pod 展開を行わない |
| `CrashLoopBackOff` / `OOMKilled` | `kubectl logs <Pod 名> --previous` で直前終了ログを確認し、設定ミス、プローブパス、メモリ上限を点検 |
| Ingress の 404 / 502 やリダイレクト不整合 | `IngressClass`、Service ポート、TLS、DNS、`app.publicOrigin` を確認し、`/main` 保持と WebSocket 透過を検証 |

## 関連ドキュメント

- クラスター準備状況診断、分散プラグイン選定、2 インスタンス検証：[クラスター構成概要](index.md)
- 従来サーバーでのマルチプロセス / コンテナ構成：[PM2 クラスターと Docker Compose 複数インスタンス](pm2-and-docker.md)
- 設定階層、環境変数、マスターキー管理：[アプリ設定](../configuration.md)
- リバースプロキシ、HTTPS、WebSocket 透過：[リバースプロキシと HTTPS](../deployment/reverse-proxy.md)
- ソースコードレベルの分散プラグイン登録・設定と拡張：[開発 › クラスターと分散バックエンド適応](../../../develop/app/engineering/cluster-adaptation.md)
