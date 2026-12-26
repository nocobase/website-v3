---
title: "Deployment mit Kubernetes und Helm"
metaDescription: "NocoBase 3 Enterprise mit mehreren Replikaten auf Kubernetes deployen: Namespaces, ConfigMap, Secret und gemeinsamen Speicher verwalten, serialisierte Migrations-Jobs ausführen, Deployments, Readiness-Probes und Ingress konfigurieren, Rolling Upgrades und Rollbacks durchführen sowie optional als Helm-Chart paketieren."
---

Wenn Ihre Organisation Kubernetes einsetzt und Multi-Node-Hochverfügbarkeit, automatische Pod-Wiederherstellung sowie standardisierte Rollouts benötigt, deployen Sie Ihr [Cluster-fähiges](overview.md) NocoBase-3-Image als Deployment mit mehreren Replikaten – und verpacken Sie die verifizierten Manifeste optional in einem Helm-Chart für die Wiederverwendung über mehrere Umgebungen hinweg.

## Voraussetzungen und Verzeichnisstruktur

Prüfen Sie zunächst, ob `kubectl` auf den richtigen Cluster zeigt, und kontrollieren Sie Knotenarchitekturen, verfügbare IngressClasses sowie (bei gemeinsam genutzten Volumes) StorageClasses:

```bash
kubectl config current-context
kubectl get nodes -L kubernetes.io/arch
kubectl get ingressclass
kubectl get storageclass
```

Stellen Sie vor dem Anwenden der Manifeste vier Voraussetzungen sicher:

- **Cluster-fähiges Image**: Für die CPU-Architektur des Clusters gebaut, mit gemeinsam genutzter Datenbank, Redis (sowie bei Bedarf RabbitMQ) und den gemäß [Überblick über Cluster-Deployments](overview.md) konfigurierten verteilten Enterprise-Plugins – und in Ihre Registry gepusht.
- **Gemeinsamer Dateispeicher**: Empfohlen wird Objektspeicher (wie S3 oder Alibaba Cloud OSS). Bei Verwendung eines Dateisystems stellen Sie eine StorageClass mit `ReadWriteMany` (RWX) bereit (z. B. NFS, CephFS oder Cloud-Dateispeicher).
- **Ingress und TLS**: Ein im Cluster installierter Ingress-Controller samt Domain und TLS-Zertifikat.
- **Eigenes Manifest-Verzeichnis**: Halten Sie alle Kubernetes-Manifeste in einem Arbeitsverzeichnis zusammen und schließen Sie `secrets.env` über `.gitignore` aus, damit niemals Secrets in Git landen:

```text
my-app-k8s/
├── .gitignore       # Schließt secrets.env und andere lokale Secret-Dateien aus
├── configmap.yml    # Eingebettete nicht-sensitive config.yaml
├── secrets.env      # Datenbankpasswort, Master-Keys usw. (niemals committen)
├── files-pvc.yml    # Gemeinsamer RWX-PVC (bei Objektspeicher weglassen)
├── db-job.yml       # Eigenständiger Datenbank-Migrations-Job
├── app.yml          # Anwendungs-Deployment und Service
└── ingress.yml      # Hostname, TLS und Ingress-Routing
```

Die folgenden Beispiele verwenden den Namespace `my-app`, das Image `registry.example.com/team/my-app:1` und die URL `https://apps.example.com/main/`. Ersetzen Sie Platzhalter in spitzen Klammern `<…>` durch echte Werte.

## Deployment mit dem Coding-Agent

Wenn Ihr lokaler Agent Zugriff auf das Anwendungs-Repository und per `kubectl` auf den Cluster hat, lassen Sie ihn zunächst das Projekt prüfen und die Manifeste zur Durchsicht erzeugen (übergeben Sie Passwörter, Schlüssel und Registry-Tokens über lokale Dateien oder bestehende Cluster-Secrets statt im Prompt):

```prompt
Erstelle für dieses Projekt ein Kubernetes-Deployment-Setup mit zwei Replikaten in einem eigenen lokalen Deployment-Verzeichnis, inklusive einer README mit wiederverwendbaren Schritten für Deployment, Upgrade, Backup, Rollback und Verifizierung.
Prüfe zuerst unsere aktuelle Konfiguration und die Abhängigkeiten, bestätige mit mir Namespace, Image-Registry, gemeinsame Datenbank, Redis, Dateispeicher und Domain, stelle sicher, dass Datenbankmigrationen in einem eigenständigen Job vor dem Rollout der Replikate laufen, und injiziere alle Secrets über Kubernetes Secrets.
Erstelle die Dateien zunächst zur Prüfung, ohne Änderungen am Cluster vorzunehmen.
```

Nach der Freigabe bitten Sie den Agenten, den Migrations-Job auszuführen, die Replikate auszurollen, das Pod-übergreifende Verhalten zu prüfen (einschließlich Löschen eines Pods zur Kontrolle von Wiederherstellung und Persistenz) und die verifizierten Manifeste optional in ein Helm-Chart zu überführen.

## Namespace, Konfiguration und gemeinsamen Speicher einrichten

### Namespace und Zugangsdaten für private Registries

```bash
mkdir -p "$HOME/my-app-k8s" && cd "$HOME/my-app-k8s"
printf "secrets.env\n" > .gitignore

kubectl create namespace my-app
kubectl -n my-app create secret docker-registry registry-pull \
  --docker-server='<registry-host>' \
  --docker-username='<registry-user>' \
  --docker-password='<registry-token>'
```

### Nicht-sensitive ConfigMap und Secret-Umgebungsvariablen

Erstellen Sie `configmap.yml` für alle nicht-sensitiven Einstellungen. Deaktivieren Sie automatische Migrationen und Seeds (`migrations.autoRun: false`, `seeds.autoRun: false`) für jede verwaltete Datenbankverbindung und ergänzen Sie Ihre Einstellungen für gemeinsame Datenbank und Redis (falls Sie unten einen RWX-PVC nutzen, setzen Sie den lokalen Festplattenpfad auf `/app/files`):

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
    # Nicht-sensitive Einstellungen für Datenbank (autoRun: false), Caching/Jobs/Queue/Realtime/Concurrency und Drive hier einfügen
```

```bash
kubectl apply -f configmap.yml
```

Erstellen Sie `secrets.env` lokal (`KEY=VALUE` pro Zeile, ohne `export` oder Anführungszeichen; behalten Sie bei bestehenden Anwendungen die bisherigen `SECRETS_KEYS`-Versionen bei) und wenden Sie die Datei als Secret an:

```text title="secrets.env"
DB_PASSWORD=<database-password>
SECRETS_KEYS=<key-version>:<key-value>
INITIAL_ADMIN_PASSWORD=<initial-admin-password>
```

```bash
kubectl -n my-app create secret generic my-app-secrets \
  --from-env-file=secrets.env --dry-run=client -o yaml | kubectl apply -f -
```

### Gemeinsamer Dateispeicher (Objektspeicher oder RWX-PVC)

Überspringen Sie diesen Schritt, wenn alle Geschäftsdateien in S3, OSS oder einem anderen Objektspeicher liegen, und entfernen Sie das Volume `files` samt `volumeMount` aus `db-job.yml` und `app.yml`. Andernfalls erstellen Sie einen RWX-PVC:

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

## Migrations-Job, Deployment und Ingress

### Eigenständiger Datenbank-Migrations-Job

Erstellen Sie `db-job.yml` mit exakt demselben Image, derselben ConfigMap und demselben Secret (`backoffLimit: 0` verhindert automatische Wiederholungsversuche nach einer fehlgeschlagenen Migration):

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

Starten Sie den Job und **warten Sie, bis er den Status `Complete` erreicht hat, bevor Sie das Deployment ausrollen**:

```bash
kubectl create -f db-job.yml
kubectl -n my-app wait --for=condition=complete job/my-app-db --timeout=600s
kubectl -n my-app logs job/my-app-db
```

### Multi-Replica-Deployment, Readiness-Probe und kontrolliertes Herunterfahren

Erstellen Sie `app.yml` mit zwei Replikaten und einer `readinessProbe` auf `/main/api/healthz` (passen Sie den Pfad an, falls Ihr Basispfad abweicht). `NOCOBASE_STRICT_STARTUP=true` schlägt bei Start-Fehlkonfigurationen sofort fehl, und `terminationGracePeriodSeconds: 60` gibt Pods genügend Zeit, laufende Anfragen abzuarbeiten und Snowflake-Worker-IDs sauber freizugeben:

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

### Ingress, HTTPS und WebSocket

Erstellen Sie das TLS-Secret und wenden Sie `ingress.yml` an. Achten Sie darauf, das Pfadpräfix `/main` beizubehalten (nicht auf `/` umschreiben) und WebSocket-Upgrades, Upload-Größenlimits sowie Proxy-Timeouts entsprechend Ihrem Ingress-Controller zu konfigurieren (siehe [Reverse-Proxy und HTTPS konfigurieren](../deployment/reverse-proxy.md)):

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

Nachdem Sie die [Abnahme-Checkliste für zwei Instanzen](overview.md#two-instance-acceptance-checklist) abgearbeitet haben, löschen Sie in der Staging-Umgebung einen Pod (`kubectl -n my-app delete pod '<pod-name>'`) und prüfen Sie, ob das Deployment ihn automatisch ersetzt und Daten sowie hochgeladene Dateien erhalten bleiben.

## Skalierung, Rolling Upgrades und Rollbacks

- **Replikate skalieren**: Führen Sie `kubectl -n my-app scale deployment/my-app --replicas=4` aus und passen Sie `spec.replicas` in `app.yml` (oder in Ihrem HPA-/GitOps-Manifest) entsprechend an.
- **Serialisierte Rolling Upgrades**: Halten Sie Änderungen am Datenbankschema abwärtskompatibel, damit laufende alte Pods während des Migrationsfensters weiter Anfragen bedienen können. Sichern Sie zuerst Datenbank, Dateien und Manifeste, prüfen Sie, ob der vorherige `my-app-db`-Job vollständig beendet ist, und führen Sie die Schritte in fester Reihenfolge aus: bei Bedarf ConfigMap/Secret aktualisieren → abgeschlossenen Job löschen und `db-job.yml` mit dem neuen Image bis zum Status `Complete` ausführen → Image in `app.yml` aktualisieren, um die Pods auszurollen. Wurden ausschließlich ConfigMap oder Secret geändert, starten Sie den Rollout über `kubectl -n my-app rollout restart deployment/my-app`.
- **Rollbacks**: `kubectl -n my-app rollout undo deployment/my-app --to-revision='<revision>'` setzt ausschließlich das Pod-Template zurück – **ConfigMap, Secret, bereits ausgeführte Datenbankmigrationen und PVC-Daten werden dabei nicht zurückgesetzt**. Prüfen Sie, ob das Ziel-Image schemakompatibel ist, stellen Sie bei Bedarf die passende Konfiguration aus dem Backup wieder her und führen Sie einen Rollout-Restart durch, wenn nur die Konfiguration geändert wurde.

## Paketierung als Helm-Chart (optional)

Wenn Sie dieses Deployment über Staging, Vorproduktion und Produktion hinweg wiederverwenden möchten, verpacken Sie die verifizierten Manifeste in ein Helm-Chart (Helm 3+):

- **Zuständigkeitsgrenze**: Lassen Sie Helm `Deployment`, `Service`, `Ingress` und den Pre-Upgrade-Migrations-`Job` verwalten. Verwalten Sie Namespace, `ConfigMap`, `Secret`, `imagePullSecrets` und den gemeinsamen `PVC` extern – **legen Sie niemals Passwörter oder Schlüssel in `values.yaml` oder per `--set` ab**.
- **Pre-Upgrade-Migrations-Hook**: Versehen Sie `templates/db-job.yaml` mit den Annotationen `helm.sh/hook: pre-install,pre-upgrade` und `helm.sh/hook-delete-policy: before-hook-creation`, damit Helm Migrationen vor dem Rollout der Pods abschließt. Vergewissern Sie sich vor jedem neuen Upgrade, dass der vorherige Job samt Pod vollständig beendet ist.
- **Rollouts bei Konfigurationsänderungen auslösen**: Fügen Sie `nocobase.com/config-revision: {{ .Values.configRevision | quote }}` zu den Annotationen des Pod-Templates hinzu und erhöhen Sie `configRevision` jedes Mal, wenn externe ConfigMap- oder Secret-Werte geändert werden.
- **Linting, Übernahme und Upgrades**: Prüfen Sie das Chart lokal mit `helm lint charts/my-app -f values-prod.yaml --strict` und `helm template` und deployen Sie anschließend mit `helm upgrade --install my-app charts/my-app -n my-app -f values-prod.yaml --wait --timeout 10m`. Wenn Sie bestehende manuell erstellte Ressourcen übernehmen möchten, ergänzen Sie vor `helm upgrade` das Label `app.kubernetes.io/managed-by=Helm` sowie die Annotationen `meta.helm.sh/release-name` und `meta.helm.sh/release-namespace`.

## Häufige Deployment-Probleme

| Symptom | Was zu prüfen ist |
| --- | --- |
| `ImagePullBackOff` | Image-Name, Tag, CPU-Architektur (`amd64` / `arm64`), Registry-Erreichbarkeit und `imagePullSecrets` im selben Namespace prüfen |
| PVC oder Pod hängt in `Pending` | Ereignisse mit `kubectl describe` prüfen: RWX-StorageClass, Volume-Binding-Modus und Knotenressourcen kontrollieren |
| `EACCES` / `permission denied` | Schreibrechte für Container-Benutzer (Standard-UID/GID `1000`) und `fsGroup: 1000` auf dem gemounteten Speicher prüfen oder Berechtigungen im Speicher-Backend anpassen |
| Migrations-Job fehlgeschlagen oder Timeout | `kubectl logs job/my-app-db` und Pod-Ereignisse prüfen; ein Timeout stoppt keinen laufenden Job – erst nach Klärung neu starten oder Pods ausrollen |
| `CrashLoopBackOff` / `OOMKilled` | `kubectl logs <pod> --previous` ausführen, um Konfigurationsfehler, Probe-Pfade oder Speicherlimits zu prüfen |
| Ingress 404 / 502 oder Weiterleitungsschleife | `IngressClass`, Service-Port, TLS, DNS und `app.publicOrigin` prüfen; sicherstellen, dass `/main` erhalten bleibt und WebSockets weitergeleitet werden |

## Weiterführende Dokumentation

- Cluster-Readiness-Prüfungen, Auswahl verteilter Backends und Zwei-Instanzen-Verifizierung: [Überblick über Cluster-Deployments](overview.md)
- Multi-Instanz-Betrieb auf klassischen Linux-Servern: [PM2-Cluster und Docker Compose](pm2-and-docker.md)
- Konfigurationsebenen, Umgebungsvariablen und Master-Keys: [Anwendungskonfiguration](../configuration.md)
- Reverse-Proxy-Header, HTTPS und WebSockets: [Reverse-Proxy und HTTPS konfigurieren](../deployment/reverse-proxy.md)
- Kubernetes-Referenz für Entwickler: [Entwicklung › Deployment mit Kubernetes](../../../core/deployment/deploy-with-kubernetes.md)
