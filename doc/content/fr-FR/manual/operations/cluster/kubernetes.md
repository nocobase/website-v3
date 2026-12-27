---
title: Déploiement avec Kubernetes et Helm
metaDescription: "Déployez NocoBase 3 Enterprise en multi-réplicas sur Kubernetes : gérez les namespaces, ConfigMap, Secret et stockage partagé, exécutez des Jobs de migration sérialisés, configurez les Deployments, sondes de disponibilité et Ingress, gérez les mises à jour progressives et retours arrière, et créez un Chart Helm."
---

Lorsque votre organisation exploite Kubernetes et nécessite une haute disponibilité multi-nœuds, une reprise automatique des pods et des déploiements standardisés, déployez votre image NocoBase 3 [adaptée au mode cluster](overview.md) sous forme de Deployment multi-réplicas — puis, si besoin, empaquetez vos manifestes validés dans un Chart Helm réutilisable d'un environnement à l'autre.

## Prérequis et structure des répertoires

Vérifiez que `kubectl` cible le bon cluster, puis inspectez l'architecture des nœuds, les `IngressClass` disponibles et (si vous utilisez des volumes partagés) les `StorageClass` :

```bash
kubectl config current-context
kubectl get nodes -L kubernetes.io/arch
kubectl get ingressclass
kubectl get storageclass
```

Contrôlez quatre prérequis avant d'appliquer les manifestes :

- **Image adaptée au mode cluster** : construite pour l'architecture CPU du cluster avec une base de données partagée, Redis (et RabbitMQ si nécessaire) ainsi que les plugins distribués Enterprise configurés selon la [Vue d'ensemble du déploiement en cluster](overview.md), puis poussée vers votre registre d'images.
- **Stockage de fichiers partagé** : le stockage objet (tel que S3 ou Alibaba Cloud OSS) est recommandé. Si vous utilisez un système de fichiers, provisionnez une `StorageClass` prenant en charge `ReadWriteMany` (RWX), comme NFS, CephFS ou un stockage de fichiers cloud.
- **Ingress et TLS** : un Ingress Controller installé dans le cluster, accompagné de votre nom de domaine et de votre certificat TLS.
- **Répertoire dédié aux manifestes** : regroupez tous les manifestes Kubernetes dans un même répertoire de travail et excluez `secrets.env` dans `.gitignore` afin qu'aucun secret ne soit jamais versionné dans Git :

```text
my-app-k8s/
├── .gitignore       # Exclut secrets.env et tout autre fichier local de secrets
├── configmap.yml    # config.yaml embarqué (paramètres non sensibles)
├── secrets.env      # Mot de passe BDD, clés maîtresses, etc. (ne jamais commiter)
├── files-pvc.yml    # PVC RWX partagé (à omettre en cas de stockage objet)
├── db-job.yml       # Job autonome de migration de base de données
├── app.yml          # Deployment et Service de l'application
└── ingress.yml      # Nom d'hôte, TLS et routage Ingress
```

Les exemples ci-dessous utilisent le namespace `my-app`, l'image `registry.example.com/team/my-app:1` et l'URL `https://apps.example.com/main/`. Remplacez les valeurs entre chevrons `<…>` par vos paramètres réels.

## Déployer avec un agent de code

Si votre agent local dispose d'un accès au dépôt de l'application et d'un accès `kubectl` au cluster, commencez par lui demander d'inspecter le projet et de générer les manifestes pour relecture (fournissez les mots de passe, clés et jetons de registre via des fichiers locaux ou des Secrets Kubernetes existants, jamais dans le prompt) :

```prompt
Génère une configuration de déploiement Kubernetes à deux réplicas pour ce projet dans un répertoire local dédié, accompagnée d'un README détaillant les étapes réutilisables de déploiement, mise à niveau, sauvegarde, retour arrière et vérification.
Inspecte d'abord notre configuration actuelle et nos dépendances, confirme avec moi le namespace, le registre d'images, la base de données partagée, Redis, le stockage de fichiers et le nom de domaine, veille à ce que les migrations de base de données s'exécutent dans un Job autonome avant le déploiement des réplicas, et injecte tous les secrets via des Secrets Kubernetes.
Génère d'abord les fichiers pour relecture sans modifier le cluster.
```

Une fois les fichiers validés, demandez à l'agent d'exécuter le Job de migration, de déployer les réplicas, de vérifier le comportement inter-pods (y compris la suppression d'un Pod pour confirmer la reprise automatique et la persistance) et, si souhaité, de convertir les manifestes vérifiés en Chart Helm.

## Configurer le namespace, la configuration et le stockage partagé

### Namespace et identifiants du registre privé

```bash
mkdir -p "$HOME/my-app-k8s" && cd "$HOME/my-app-k8s"
printf "secrets.env\n" > .gitignore

kubectl create namespace my-app
kubectl -n my-app create secret docker-registry registry-pull \
  --docker-server='<registry-host>' \
  --docker-username='<registry-user>' \
  --docker-password='<registry-token>'
```

### ConfigMap non sensible et variables d'environnement Secret

Créez `configmap.yml` pour héberger les paramètres non sensibles. Désactivez les migrations et seeds automatiques (`migrations.autoRun: false`, `seeds.autoRun: false`) sur chaque connexion gérée, puis ajoutez votre configuration partagée de base de données et de Redis (si vous utilisez un PVC RWX ci-dessous, pointez le disque local vers `/app/files`) :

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
    # Fusionnez ici les paramètres non sensibles de base de données (autoRun: false), caching/jobs/queue/realtime/concurrency et drive
```

```bash
kubectl apply -f configmap.yml
```

Créez `secrets.env` en local (`CLE=VALEUR` par ligne, sans `export` ni guillemets ; conservez les versions existantes de `SECRETS_KEYS` pour une application déjà déployée) et appliquez-le en tant que Secret :

```text title="secrets.env"
DB_PASSWORD=<database-password>
SECRETS_KEYS=<key-version>:<key-value>
INITIAL_ADMIN_PASSWORD=<initial-admin-password>
```

```bash
kubectl -n my-app create secret generic my-app-secrets \
  --from-env-file=secrets.env --dry-run=client -o yaml | kubectl apply -f -
```

### Stockage de fichiers partagé (stockage objet ou PVC RWX)

Ignorez cette étape si tous les fichiers métier résident dans S3, OSS ou un autre stockage objet, et retirez le volume `files` ainsi que son `volumeMount` de `db-job.yml` et `app.yml`. Sinon, créez un PVC RWX :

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

## Job de migration, Deployment et Ingress

### Job autonome de migration de base de données

Créez `db-job.yml` en utilisant exactement la même image, la même ConfigMap et le même Secret (`backoffLimit: 0` évite les relances automatiques après une migration en échec) :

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

Exécutez le Job et **attendez qu'il passe à l'état `Complete` avant de déployer le Deployment** :

```bash
kubectl create -f db-job.yml
kubectl -n my-app wait --for=condition=complete job/my-app-db --timeout=600s
kubectl -n my-app logs job/my-app-db
```

### Deployment multi-réplicas, sonde de disponibilité et arrêt gracieux

Créez `app.yml` avec deux réplicas et une `readinessProbe` ciblant `/main/api/healthz` (adaptez le chemin si votre chemin de montage diffère). `NOCOBASE_STRICT_STARTUP=true` échoue rapidement en cas d'erreur de configuration au démarrage, et `terminationGracePeriodSeconds: 60` laisse aux pods le temps de drainer les requêtes en cours et de libérer proprement leurs identifiants de worker Snowflake :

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

### Ingress, HTTPS et WebSocket

Créez le Secret TLS et appliquez `ingress.yml` en préservant le préfixe `/main` sans le réécrire en `/`, puis configurez la mise à niveau WebSocket, les limites de taille de téléversement et les délais d'expiration proxy selon votre Ingress Controller (voir [Configurer le reverse proxy et HTTPS](../deployment/reverse-proxy.md)) :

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

Après avoir validé la [liste de contrôle de recette à deux instances](overview.md#two-instance-acceptance-checklist), supprimez un Pod en préproduction (`kubectl -n my-app delete pod '<pod-name>'`) et vérifiez que le Deployment le recrée automatiquement tandis que les données et fichiers téléversés restent intacts.

## Mise à l'échelle, mises à jour progressives et retours arrière

- **Adapter le nombre de réplicas** : exécutez `kubectl -n my-app scale deployment/my-app --replicas=4` et synchronisez `spec.replicas` dans `app.yml` (ou dans votre manifeste HPA / GitOps).
- **Mises à jour progressives sérialisées** : conservez des évolutions de schéma rétrocompatibles afin que les anciens pods puissent continuer à servir le trafic pendant la fenêtre de migration. Sauvegardez d'abord la base de données, les fichiers et les manifestes, vérifiez que le précédent Job `my-app-db` est bien terminé, puis appliquez les changements dans l'ordre : mettez à jour la ConfigMap / le Secret si nécessaire → supprimez le Job terminé et lancez `db-job.yml` avec la nouvelle image jusqu'à `Complete` → mettez à jour l'image dans `app.yml` pour déclencher le déploiement progressif des pods. Si seuls la ConfigMap ou le Secret ont changé, lancez `kubectl -n my-app rollout restart deployment/my-app`.
- **Retours arrière** : `kubectl -n my-app rollout undo deployment/my-app --to-revision='<revision>'` rétablit uniquement le modèle de Pod — il **ne revient pas sur la ConfigMap, le Secret, les migrations de base de données appliquées ni les données du PVC**. Assurez-vous que l'image cible est compatible avec le schéma actuel, restaurez la configuration correspondante depuis votre sauvegarde si besoin, et exécutez un `rollout restart` si seule la configuration a été modifiée.

## Empaqueter sous forme de Chart Helm (optionnel)

Pour réutiliser ce déploiement en recette, préproduction et production, encapsulez les manifestes validés dans un Chart Helm (Helm 3+) :

- **Périmètre de gestion** : confiez à Helm la gestion du `Deployment`, du `Service`, de l'`Ingress` et du `Job` de migration pré-mise à niveau. Laissez le namespace, la `ConfigMap`, le `Secret`, les `imagePullSecrets` et le `PVC` partagé gérés en externe — **ne placez jamais de mots de passe ni de clés dans `values.yaml` ou `--set`**.
- **Hook de migration pré-mise à niveau** : annotez `templates/db-job.yaml` avec `helm.sh/hook: pre-install,pre-upgrade` et `helm.sh/hook-delete-policy: before-hook-creation` afin que Helm termine les migrations avant de déployer les pods. Vérifiez toujours que le Job précédent et son Pod sont terminés avant de lancer une nouvelle mise à niveau.
- **Déclencher les redéploiements de configuration** : ajoutez `nocobase.com/config-revision: {{ .Values.configRevision | quote }}` aux annotations du modèle de Pod et incrémentez `configRevision` à chaque modification de la ConfigMap ou du Secret externe.
- **Validation, reprise et mise à niveau** : validez localement avec `helm lint charts/my-app -f values-prod.yaml --strict` et `helm template`, puis déployez via `helm upgrade --install my-app charts/my-app -n my-app -f values-prod.yaml --wait --timeout 10m`. Pour reprendre des ressources créées manuellement, ajoutez le label `app.kubernetes.io/managed-by=Helm` et les annotations `meta.helm.sh/release-name` / `meta.helm.sh/release-namespace` avant d'exécuter `helm upgrade`.

## Problèmes courants de déploiement

| Symptôme | Points à vérifier |
| --- | --- |
| `ImagePullBackOff` | Vérifiez le nom de l'image, son tag, l'architecture CPU (`amd64` / `arm64`), la connectivité au registre et `imagePullSecrets` dans le même namespace |
| PVC ou Pod bloqué en `Pending` | Inspectez les événements via `kubectl describe` pour vérifier la `StorageClass` RWX, le mode de liaison de volume et les ressources disponibles sur les nœuds |
| `EACCES` / `permission denied` | Vérifiez les droits en écriture de l'utilisateur conteneur (UID/GID `1000` par défaut) et de `fsGroup: 1000` sur le stockage monté, ou ajustez les permissions côté serveur de stockage |
| Job de migration en échec ou en timeout | Consultez `kubectl logs job/my-app-db` et les événements du Pod ; un timeout n'arrête pas un Job en cours — ne le relancez pas et ne déployez pas les pods tant que le problème n'est pas résolu |
| `CrashLoopBackOff` / `OOMKilled` | Exécutez `kubectl logs <pod> --previous` pour repérer les erreurs de configuration, chemins de sonde ou limites mémoire |
| Ingress 404 / 502 ou boucle de redirection | Vérifiez `IngressClass`, le port du Service, TLS, le DNS et `app.publicOrigin`, en vous assurant que `/main` est préservé et que les WebSockets sont relayés |

## Documentation associée

- Contrôles de préparation au cluster, choix des backends distribués et vérification à deux instances : [Vue d'ensemble du déploiement en cluster](overview.md)
- Hébergement multi-instances sur serveurs Linux classiques : [PM2 cluster et Docker Compose](pm2-and-docker.md)
- Couches de configuration, variables d'environnement et clés maîtresses : [Configuration de l'application](../configuration.md)
- En-têtes reverse proxy, HTTPS et WebSockets : [Configurer le reverse proxy et HTTPS](../deployment/reverse-proxy.md)
- Référence Kubernetes pour développeurs : [Développer › Déployer avec Kubernetes](../../../core/deployment/deploy-with-kubernetes.md)
