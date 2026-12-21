---
title: Kubernetes and Helm deployment
metaDescription: "Deploy multi-replica NocoBase 3 Enterprise on Kubernetes: manage namespaces, ConfigMap, Secret, and shared storage, run serialized migration Jobs, configure Deployments, readiness probes, and Ingress, handle rolling upgrades and rollbacks, and optionally package as a Helm Chart."
minimumEdition: enterprise
---

When your organization runs Kubernetes and needs multi-node high availability, automatic pod recovery, and standardized rollouts, deploy your [cluster-adapted](index.md) NocoBase 3 image as a multi-replica Deployment—and optionally wrap the verified manifests into a Helm Chart for multi-environment reuse.

## Prerequisites and directory layout

Confirm `kubectl` targets the right cluster and inspect node architectures, available IngressClasses, and (if using shared volumes) StorageClasses:

```bash
kubectl config current-context
kubectl get nodes -L kubernetes.io/arch
kubectl get ingressclass
kubectl get storageclass
```

Verify four prerequisites before applying manifests:

- **Cluster-adapted image**: Built for the cluster's CPU architecture with shared database, Redis (and RabbitMQ if needed), and Enterprise distributed plugins configured per [Cluster deployment overview](index.md), and pushed to your registry.
- **Shared file storage**: Object storage (such as S3 or Alibaba Cloud OSS) is recommended. If using filesystem storage, provision a `ReadWriteMany` (RWX) StorageClass (such as NFS, CephFS, or cloud file storage).
- **Ingress and TLS**: An Ingress Controller installed in the cluster along with your domain and TLS certificate.
- **Dedicated manifest directory**: Keep all Kubernetes manifests in one working directory and exclude `secrets.env` in `.gitignore` so secrets never enter Git:

```text
my-app-k8s/
├── .gitignore       # Excludes secrets.env and other local secret files
├── configmap.yml    # Embedded non-sensitive config.yaml
├── secrets.env      # Database password, master keys, etc. (never commit)
├── files-pvc.yml    # Shared RWX PVC (omit when using object storage)
├── db-job.yml       # Standalone database migration Job
├── app.yml          # Application Deployment and Service
└── ingress.yml      # Hostname, TLS, and ingress routing
```

Examples below use namespace `my-app`, image `registry.example.com/team/my-app:1`, and URL `https://apps.example.com/main/`. Replace angle-bracket `<…>` placeholders with real values.

## Using natural language to generate and run deployment with an Agent

If your local Agent has access to the application repository and `kubectl` access to the cluster, start by having it inspect the project and generate manifests for review (supply passwords, keys, and registry tokens via local files or existing cluster Secrets rather than in the prompt):

```prompt
Generate a two-replica Kubernetes deployment setup for this project in a dedicated local deployment directory, including a README with reusable deploy, upgrade, backup, rollback, and verification steps.
Inspect our current config and dependencies first, confirm the namespace, image registry, shared database, Redis, file storage, and domain with me, ensure database migrations run in a standalone Job before replicas roll out, and inject all secrets via Kubernetes Secrets.
Generate the files for review first without modifying the cluster.
```

Once reviewed, ask the Agent to run the migration Job, roll out replicas, verify cross-pod behavior (including deleting one Pod to confirm recovery and persistence), and optionally convert the verified manifests into a Helm Chart.

## Setting up namespace, config, and shared storage

### Namespace and private registry credentials

```bash
mkdir -p "$HOME/my-app-k8s" && cd "$HOME/my-app-k8s"
printf "secrets.env\n" > .gitignore

kubectl create namespace my-app
kubectl -n my-app create secret docker-registry registry-pull \
  --docker-server='<registry-host>' \
  --docker-username='<registry-user>' \
  --docker-password='<registry-token>'
```

### Non-sensitive ConfigMap and Secret environment variables

Create `configmap.yml` holding non-sensitive settings. Disable automatic migrations and seeds (`migrations.autoRun: false`, `seeds.autoRun: false`) on every managed database connection, and add your shared database and Redis settings (if using an RWX PVC below, set the local disk path to `/app/files`):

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
    # Merge non-sensitive database (autoRun: false), caching/jobs/queue/realtime/concurrency, and drive settings here
```

```bash
kubectl apply -f configmap.yml
```

Create `secrets.env` locally (`KEY=VALUE` per line, no `export` or quotes; preserve existing `SECRETS_KEYS` versions for existing apps) and apply it as a Secret:

```text title="secrets.env"
DB_PASSWORD=<database-password>
SECRETS_KEYS=<key-version>:<key-value>
INITIAL_ADMIN_PASSWORD=<initial-admin-password>
```

```bash
kubectl -n my-app create secret generic my-app-secrets \
  --from-env-file=secrets.env --dry-run=client -o yaml | kubectl apply -f -
```

### Shared file storage (object storage or RWX PVC)

Skip this step if all business files live in S3, OSS, or another object store, and remove the `files` volume and volumeMount from `db-job.yml` and `app.yml`. Otherwise, create an RWX PVC:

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

## Migration Job, Deployment, and Ingress

### Standalone database migration Job

Create `db-job.yml` using the exact same image, ConfigMap, and Secret (`backoffLimit: 0` prevents automatic retries after a failed migration):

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

Run the Job and **wait until it reaches `Complete` before rolling out the Deployment**:

```bash
kubectl create -f db-job.yml
kubectl -n my-app wait --for=condition=complete job/my-app-db --timeout=600s
kubectl -n my-app logs job/my-app-db
```

### Multi-replica Deployment, readiness probe, and graceful shutdown

Create `app.yml` with two replicas and a `readinessProbe` targeting `/main/api/healthz` (update the path if your base path differs). `NOCOBASE_STRICT_STARTUP=true` fails fast on startup misconfigurations, and `terminationGracePeriodSeconds: 60` gives pods time to drain requests and return Snowflake worker IDs cleanly:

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

### Ingress, HTTPS, and WebSocket

Create the TLS Secret and apply `ingress.yml`, preserving the `/main` path prefix without rewriting it to `/`, and configuring WebSocket upgrades, upload body limits, and proxy timeouts per your Ingress Controller (see [Reverse proxy and HTTPS](../deployment/reverse-proxy.md)):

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

After verifying the [two-instance acceptance checklist](index.md#two-instance-acceptance-checklist), delete one Pod in staging (`kubectl -n my-app delete pod '<pod-name>'`) and verify that the Deployment replaces it automatically while data and uploaded files remain intact.

## Scaling, rolling upgrades, and rollbacks

- **Scaling replicas**: Run `kubectl -n my-app scale deployment/my-app --replicas=4` and sync `spec.replicas` in `app.yml` (or your HPA / GitOps manifest).
- **Serialized rolling upgrades**: Keep database schema changes backward-compatible so running old pods continue serving during the migration window. Back up database, files, and manifests first, confirm the prior `my-app-db` Job has fully finished, then apply changes in order: update ConfigMap/Secret if needed → delete the finished Job and run `db-job.yml` with the new image until `Complete` → update the image in `app.yml` to roll out pods. If only ConfigMap or Secret changed, trigger `kubectl -n my-app rollout restart deployment/my-app`.
- **Rollbacks**: `kubectl -n my-app rollout undo deployment/my-app --to-revision='<revision>'` reverts only the Pod template—it **does not revert ConfigMap, Secret, applied database migrations, or PVC data**. Confirm the target image is schema-compatible, restore matching configuration from backup when needed, and run a rollout restart if only configuration changed.

## Packaging as a Helm Chart (optional)

When reusing this deployment across staging, pre-production, and production, wrap the verified manifests into a Helm Chart (Helm 3+):

- **Ownership boundary**: Let Helm manage `Deployment`, `Service`, `Ingress`, and the pre-upgrade migration `Job`. Keep the namespace, `ConfigMap`, `Secret`, `imagePullSecrets`, and shared `PVC` managed externally—**never place passwords or keys in `values.yaml` or `--set`**.
- **Pre-upgrade migration hook**: Annotate `templates/db-job.yaml` with `helm.sh/hook: pre-install,pre-upgrade` and `helm.sh/hook-delete-policy: before-hook-creation` so Helm finishes migrations before rolling out pods. Always confirm the prior Job and its Pod have terminated before launching a new upgrade.
- **Triggering config rollouts**: Add `nocobase.com/config-revision: {{ .Values.configRevision | quote }}` to the Pod template annotations and increment `configRevision` whenever external ConfigMap or Secret values change.
- **Linting, adoption, and upgrades**: Validate locally with `helm lint charts/my-app -f values-prod.yaml --strict` and `helm template`, then deploy with `helm upgrade --install my-app charts/my-app -n my-app -f values-prod.yaml --wait --timeout 10m`. When adopting existing manual resources, add the `app.kubernetes.io/managed-by=Helm` label and `meta.helm.sh/release-name` / `meta.helm.sh/release-namespace` annotations before running `helm upgrade`.

## Common deployment issues

| Symptom | What to check |
| --- | --- |
| `ImagePullBackOff` | Verify image name, tag, CPU architecture (`amd64` / `arm64`), registry connectivity, and `imagePullSecrets` in the same namespace |
| PVC or Pod stuck in `Pending` | Inspect events with `kubectl describe` to check the RWX StorageClass, volume binding mode, and node resources |
| `EACCES` / `permission denied` | Verify container user (default UID/GID `1000`) and `fsGroup: 1000` write permissions on mounted storage, or adjust permissions on the storage backend |
| Migration Job failed or timed out | Inspect `kubectl logs job/my-app-db` and Pod events; a timeout does not stop a running Job—do not resubmit or roll out pods until resolved |
| `CrashLoopBackOff` / `OOMKilled` | Run `kubectl logs <pod> --previous` to check configuration errors, probe paths, or memory limits |
| Ingress 404 / 502 or redirect loop | Verify `IngressClass`, Service port, TLS, DNS, and `app.publicOrigin`, ensuring `/main` is preserved and WebSockets are forwarded |

## Related documentation

- Cluster readiness checks, distributed backend selection, and two-instance verification: [Cluster deployment overview](index.md)
- Multi-instance hosting on traditional Linux servers: [PM2 cluster and Docker Compose](pm2-and-docker.md)
- Configuration layers, environment variables, and master keys: [Application configuration](../configuration.md)
- Reverse proxy headers, HTTPS, and WebSockets: [Reverse proxy and HTTPS](../deployment/reverse-proxy.md)
- Code-level distributed backend registration and extensions: [Develop › Cluster and distributed backend adaptation](../../../develop/app/engineering/cluster-adaptation.md)
