---
title: Kubernetes 与 Helm 部署
metaDescription: "在 Kubernetes 集群中部署多副本 NocoBase 3 企业版应用：管理命名空间、ConfigMap、Secret 与共享存储，通过独立 Job 串行执行数据库迁移，配置 Deployment、健康探针与 Ingress，完成扩缩容、滚动升级、回退及可选 Helm Chart 封装。"
minimumEdition: enterprise
---

当企业已有 Kubernetes 集群并需要跨节点高可用、自动拉起与标准化发布时，可以按本指南将已完成[集群适配](index.md)的 NocoBase 3 镜像部署为多副本 Deployment，并在需要复用模板时进一步整理为 Helm Chart。

## 集群前置准备与目录结构

先在管理机确认 `kubectl` 指向目标集群，并查清节点架构、可用的 IngressClass 以及（使用共享卷时的）StorageClass：

```bash
kubectl config current-context
kubectl get nodes -L kubernetes.io/arch
kubectl get ingressclass
kubectl get storageclass
```

部署前确认四项前置条件已就绪：

- **已完成集群适配的镜像**：按[集群部署总览](index.md)接入共享数据库、Redis（及按需 RabbitMQ）与所需企业版分布式插件，构建与集群节点架构匹配的镜像并推送至镜像仓库。
- **共享存储方案**：推荐使用对象存储（如 S3、阿里云 OSS）；若使用文件系统存储业务文件，需准备支持多节点同时读写（`ReadWriteMany`，RWX）的 StorageClass（如 NFS、CephFS 或云文件存储）。
- **访问入口与证书**：集群已安装 Ingress Controller，并备好应用域名与 TLS 证书。
- **独立部署目录**：在管理机创建工作目录统一保存清单文件，敏感环境变量文件 `secrets.env` 加入 `.gitignore` 绝不提交到 Git：

```text
my-app-k8s/
├── .gitignore       # 排除 secrets.env 等本地敏感文件
├── configmap.yml    # 内嵌非敏感 config.yaml
├── secrets.env      # 数据库密码、主密钥等敏感变量（不提交 Git）
├── files-pvc.yml    # 共享文件 PVC（使用对象存储时可省略）
├── db-job.yml       # 独立数据库迁移 Job
├── app.yml          # 应用 Deployment 与 Service
└── ingress.yml      # 域名、HTTPS 与入口路由
```

下文以命名空间 `my-app`、镜像 `registry.example.com/team/my-app:1`、访问地址 `https://apps.example.com/main/` 为例，部署时将尖括号 `<…>` 替换为实际值。

## 用自然语言让 Agent 生成与执行部署

如果你的本地开发 Agent 可访问应用仓库并具备目标集群的 `kubectl` 权限，可以先让它检查项目并生成清单供审核（密码、密钥与镜像仓库令牌通过本地文件或集群已有 Secret 提供，不要写进提示词）：

```prompt
请结合当前项目生成一套 Kubernetes 双副本部署方案，清单保存在本地部署目录并附上 README 说明可复用的部署、升级、备份、回退和验收步骤。
先检查现有配置与依赖服务，与我确认命名空间、镜像仓库、数据库、Redis、文件存储方式和访问域名；确保数据库迁移由独立 Job 先行执行，敏感值全部通过 Secret 注入。
先生成文件供我审核，不要直接操作集群。
```

审核确认方案后，再让 Agent 按序执行迁移 Job、拉起多副本并完成跨 Pod 验收（含验证删除一个 Pod 后自动补齐、数据与文件不丢失）；需要多环境复用时，也可进一步让 Agent 把已验证的清单整理为 Helm Chart。

## 准备命名空间、配置与共享存储

### 命名空间与私有镜像拉取凭据

```bash
mkdir -p "$HOME/my-app-k8s" && cd "$HOME/my-app-k8s"
printf "secrets.env\n" > .gitignore

kubectl create namespace my-app
kubectl -n my-app create secret docker-registry registry-pull \
  --docker-server='<镜像仓库地址>' \
  --docker-username='<仓库用户名>' \
  --docker-password='<仓库访问令牌>'
```

### ConfigMap 非敏感配置与 Secret 环境变量

创建 `configmap.yml` 存放非敏感配置。务必为受管理数据库连接显式关闭自动迁移与种子执行（`migrations.autoRun: false`、`seeds.autoRun: false`），并补充共享数据库、Redis 等非敏感连接参数（若使用下文 RWX 共享卷，将本地磁盘路径设为 `/app/files`）：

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
    # 在此合并 database（migrations/seeds autoRun: false）、caching/jobs/queue/realtime/concurrency、drive 等非敏感配置
```

```bash
kubectl apply -f configmap.yml
```

在本地创建 `secrets.env`（每行 `变量名=值`，不加 `export` 或引号；已有应用保留原有 `SECRETS_KEYS` 密钥版本），然后生成集群 Secret：

```text title="secrets.env"
DB_PASSWORD=<数据库密码>
SECRETS_KEYS=<密钥版本>:<密钥值>
INITIAL_ADMIN_PASSWORD=<初始管理员密码>
```

```bash
kubectl -n my-app create secret generic my-app-secrets \
  --from-env-file=secrets.env --dry-run=client -o yaml | kubectl apply -f -
```

### 共享文件存储（对象存储或 RWX PVC）

如果业务文件已全部使用 S3、OSS 等对象存储，可跳过本节，并从后续 `db-job.yml` 与 `app.yml` 中删去 `files` 卷与挂载。若使用共享文件系统，创建支持 `ReadWriteMany` 的 PVC：

```yaml title="files-pvc.yml"
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: my-app-files
  namespace: my-app
spec:
  accessModes:
    - ReadWriteMany
  storageClassName: "<支持 RWX 的 StorageClass 名称>"
  resources:
    requests:
      storage: 10Gi
```

```bash
kubectl apply -f files-pvc.yml
kubectl -n my-app get pvc my-app-files
```

## 数据库更新 Job、Deployment 与 Ingress

### 使用独立 Job 执行数据库迁移

创建 `db-job.yml`，使用与应用相同的镜像、ConfigMap 与 Secret 单独执行一次数据库更新（`backoffLimit: 0` 关闭失败自动重试，避免重复跑失败迁移）：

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

提交 Job 并等待完成，**确认状态为 `Complete` 后再部署应用**：

```bash
kubectl create -f db-job.yml
kubectl -n my-app wait --for=condition=complete job/my-app-db --timeout=600s
kubectl -n my-app logs job/my-app-db
```

### 部署多副本 Deployment、探针与优雅退出

创建 `app.yml`，运行两个副本并通过 `readinessProbe` 检查 `/main/api/healthz`（修改挂载路径时同步调整探针路径）。`NOCOBASE_STRICT_STARTUP=true` 让启动异常尽早退出，`terminationGracePeriodSeconds: 60` 为优雅退出和归还 Snowflake 编号预留时间：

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

### 配置 Ingress、HTTPS 与 WebSocket

创建 TLS Secret 并配置 `ingress.yml`（转发时保留 `/main` 路径前缀，不要重写为 `/`；按所用 Ingress Controller 规范开启 WebSocket 升级、上传大小与长连接超时，详见[配置反向代理与 HTTPS](../deployment/reverse-proxy.md)）：

```bash
kubectl -n my-app create secret tls my-app-tls \
  --cert='<TLS 证书链文件路径>' \
  --key='<TLS 私钥文件路径>'
```

```yaml title="ingress.yml"
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: my-app
  namespace: my-app
spec:
  ingressClassName: "<IngressClass 名称>"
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

上线后除按[双实例上线前验收清单](index.md#双实例上线前验收清单)逐项验证外，建议在测试环境主动删除一个应用 Pod（`kubectl -n my-app delete pod '<Pod 名称>'`），确认 Deployment 自动补齐副本且业务数据与上传文件不受影响。

## 扩缩容、滚动升级与回退

- **调整副本数**：运行 `kubectl -n my-app scale deployment/my-app --replicas=4` 并在确认就绪后同步更新 `app.yml` 中的 `spec.replicas`（若使用 HPA 或 GitOps 则改对应声明）。
- **串行滚动升级**：数据库变更须保持向后兼容，确保迁移完成后旧副本仍可短暂读写。每次升级先备份数据库、文件与配置，确认上一次 `my-app-db` Job 已完全结束，再按顺序执行：更新 ConfigMap / Secret（如有变更）→ 删旧 Job 并以新镜像执行 `db-job.yml` 直至 `Complete` → 更新 `app.yml` 镜像触发滚动替换。若仅改了 ConfigMap 或 Secret 而未改镜像，执行 `kubectl -n my-app rollout restart deployment/my-app` 让副本重新加载配置。
- **回退原则**：`kubectl -n my-app rollout undo deployment/my-app --to-revision='<修订号>'` 只回退 Pod 模板，**不会回退 ConfigMap、Secret、已执行的数据库迁移或 PVC 数据**。回退前先确认目标镜像与当前数据结构兼容，必要时同步恢复备份的配置并执行滚动重启。

## 整理为 Helm Chart（可选）

需要将上述清单复用到测试、预发布、生产等多套环境时，可基于已验证的清单封装为 Helm Chart（Helm 3+）：

- **职责划分**：由 Helm 管理 `Deployment`、`Service`、`Ingress` 以及带发布前钩子的迁移 `Job`；命名空间、`ConfigMap`、`Secret`、`imagePullSecrets` 与共享 `PVC` 继续作为外部基础设施独立维护，**不要把密码或密钥写进 `values.yaml` 或 `--set`**。
- **发布前迁移门禁**：在 `templates/db-job.yaml` 中添加 `helm.sh/hook: pre-install,pre-upgrade` 与 `helm.sh/hook-delete-policy: before-hook-creation`，确保 Helm 先跑通数据库迁移再滚动更新应用；每次发布前确认上一次 Job 及其 Pod 已结束。
- **触发配置滚动**：在 Deployment Pod 模板注解中加入 `nocobase.com/config-revision: {{ .Values.configRevision | quote }}`，外部 ConfigMap 或 Secret 变更时递增该值即可随 `helm upgrade --install` 自动触发滚动更新。
- **校验与发布**：发布前先跑 `helm lint charts/my-app -f values-prod.yaml --strict` 与 `helm template` 核对渲染结果，再运行 `helm upgrade --install my-app charts/my-app -n my-app -f values-prod.yaml --wait --timeout 10m`。已有手工部署改由 Helm 接管时，先为原 `Deployment`、`Service`、`Ingress` 补齐 `app.kubernetes.io/managed-by=Helm` 标签与 `meta.helm.sh/release-name`、`meta.helm.sh/release-namespace` 注解。

## 常见部署问题

| 现象 | 检查与处理 |
| --- | --- |
| `ImagePullBackOff` | 检查镜像名、标签、节点架构（`amd64` / `arm64`）、仓库连通性与同命名空间的 `imagePullSecrets` |
| PVC 或 Pod 长时间 `Pending` | 用 `kubectl describe` 查看事件，核对 RWX StorageClass、卷绑定策略与节点资源余量 |
| `EACCES` / `permission denied` | 确认容器运行用户（默认 UID/GID `1000`）与 `fsGroup: 1000` 对挂载卷有读写权，或由存储端赋权 |
| 迁移 Job 失败或等待超时 | 查看 `kubectl logs job/my-app-db` 与 Pod 事件；超时不代表 Job 已停止，排查完毕前不重复提交、不上线新副本 |
| `CrashLoopBackOff` / `OOMKilled` | 用 `kubectl logs <Pod> --previous` 查看上次退出日志，排查配置错误、探针路径或内存上限 |
| Ingress 返回 404 / 502 或跳转异常 | 核对 `IngressClass`、Service 端口、TLS、DNS 与 `app.publicOrigin`，确认转发保留 `/main` 且未阻断 WebSocket |

## 相关文档

- 集群就绪检查、分布式后端选型与双实例验收：[集群部署总览](index.md)
- 传统服务器上的多实例部署：[PM2 集群与 Docker Compose 多实例](pm2-and-docker.md)
- 配置分层、环境变量与主密钥管理：[应用配置](../configuration.md)
- 反向代理、HTTPS 与 WebSocket 转发：[配置反向代理与 HTTPS](../deployment/reverse-proxy.md)
- 源码级分布式插件适配与扩展参考：[开发 › 集群与分布式后端适配](../../../develop/app/engineering/cluster-adaptation.md)
