---
title: Stockage de fichiers
metaDescription: "Utilisez @nocobase/drive (disques locaux, S3 et Alibaba Cloud OSS) et @nocobase/app-plugin-file (tables de fichiers métier, téléversements en streaming, téléchargements privés, nettoyage en cas d'annulation de transaction et configuration de production) sur le serveur NocoBase 3."
---

NocoBase 3 sépare le stockage de fichiers en deux couches. La couche inférieure, `@nocobase/drive` (accompagnée de `@nocobase/app-server/drive`), abstrait les différences entre les systèmes de fichiers locaux, le stockage objet compatible S3 et Alibaba Cloud OSS, et fournit le singleton de conteneur `driveManagerToken`. Construite par-dessus, le plugin intégré `@nocobase/app-plugin-file` fournit des Repositories pour tables de fichiers métier, des routes de téléversement en streaming et de téléchargement de contenu, des limites de téléversement par disque et le nettoyage lors d'un rollback de transaction.

Le modèle par défaut enregistre déjà `DriveProvider` dans `server/app.ts`, préconfigure un disque local privé `local` (pointant vers `paths.storage()`) dans `server/config/drive.ts` et enregistre `@nocobase/app-plugin-file/server` dans `server/plugins.ts`. **En développement local, vous pouvez lire et écrire des objets ou monter des endpoints de pièces jointes métier directement, sans aucune configuration supplémentaire.**

> [!TIP]
> Pour ajouter, modifier et vérifier les disques ainsi que consulter les statistiques d'utilisation dans la console, consultez [Stockage de fichiers](../../../manual/foundation/file-storage.md) dans le manuel utilisateur. Pour choisir entre de petites colonnes binaires et des tables de fichiers dédiées, consultez [Collections et champs](../database/collections.md). Pour les exigences de stockage partagé multi-instances, consultez [Déploiement](../deployment.md).

## Responsabilités et choix de la couche

| Critère | Couche pilote inférieure (`@nocobase/drive`) | Couche fichiers métier (`@nocobase/app-plugin-file`) |
| --- | --- | --- |
| Idéal pour | Lectures et écritures d'objets bruts sans table de fichiers dédiée, comme des exports de rapports temporaires ou des artefacts de build | Pièces jointes métier, avatars, factures et contrats nécessitant une table de métadonnées, des téléversements HTTP et un aperçu côté frontend |
| Points d'entrée principaux | `driveManagerToken` | `serverFileRepositoryManagerToken`, `defineFileRepositoryApiRoutes` |
| Métadonnées et routes | N'écrit aucun enregistrement en base de données et n'expose aucune route HTTP | Maintient des tables de fichiers indépendantes par domaine métier et génère automatiquement les routes de téléversement, de consultation et de téléchargement de contenu |
| Limites et cohérence | Fournit `getUploadLimit(disk)` pour lire les limites ; les écritures directes ne passent pas par les contrôles de taille HTTP | Contrôles de taille et de nombre de fichiers en streaming multipart, compensation en cas d'échec de téléversement et nettoyage transactionnel `afterRollback` |

## Démarrage rapide

### Scénario 1 : lire et écrire directement des objets bruts (`@nocobase/drive`)

Lorsque vous avez uniquement besoin de lire et d'écrire des fichiers bruts sans table de métadonnées, résolvez `driveManagerToken` depuis le conteneur et appelez `drive.use(diskName?)` pour obtenir une instance de disque :

```ts
// server/services/export-report.ts
import type { Application } from '@nocobase/app-server/application';
import { driveManagerToken } from '@nocobase/app-server/drive';

export async function saveDailyReport(
  app: Application,
  reportDate: string,
  csvContent: string,
): Promise<Uint8Array> {
  const drive = app.container.resolve(driveManagerToken);
  const disk = drive.use(); // Utilise drive.default si omis (local dans le modèle par défaut)
  const key = `reports/${reportDate}.csv`;

  await disk.put(key, csvContent, { contentType: 'text/csv; charset=utf-8' });
  return disk.getBytes(key);
}
```

- **Les clés d'objet doivent être relatives à la racine du disque** : passez des chemins relatifs comme `reports/2026-09-10.csv`, jamais de chemins absolus du système d'exploitation, d'URL complètes ni de chemins déjà encodés en URL.
- **Réutilise des singletons et contourne le plugin de fichiers** : `drive.use(name)` crée une instance de pilote à la première utilisation et la met en cache jusqu'à ce que les paramètres de ce disque changent. Les écritures directes ne créent pas d'enregistrements de métadonnées et n'appliquent pas les limites de téléversement du plugin de fichiers.
- **Les disques peuvent changer pendant l'exécution de l'application** : appelez `drive.use()` pour chaque opération et ne conservez ni instance de disque ni nom du disque par défaut dans un champ de service. Enregistrez le nom du disque avec la clé d'objet et ouvrez le disque enregistré avec `useRecorded()` lors de la lecture. Si une autre instance vient tout juste d'ajouter ce disque, `useRecorded()` recharge d'abord la configuration une fois. Ne l'appelez pas à l'intérieur d'une transaction de base de données.

```ts
const name = app.config.get<AppDriveConfig>('drive')!.default;
await drive.use(name).put(key, content);
// Enregistrez { disk: name, key } avec votre enregistrement métier

const disk = await drive.useRecorded(record.disk);
const stream = await disk.getStream(record.key);
```

### Scénario 2 : téléverser et télécharger des pièces jointes métier (`@nocobase/app-plugin-file`)

`@nocobase/app-plugin-file` maintient une table de fichiers dédiée par domaine métier plutôt que de regrouper toutes les pièces jointes du site dans une unique table globale. Deux étapes suffisent pour mettre en place le flux complet :

#### Étape 1 : créer une migration pour la table de fichiers métier

Créez une migration dans `database/main/migrations/` déclarant explicitement les 9 colonnes standard et ajoutant les index nécessaires :

```ts
// database/main/migrations/202609100001_create_order_attachments.ts
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202609100001_create_order_attachments',
  async up({ builder }) {
    await builder.createCollection('orderAttachments', (collection) => {
      collection.uuid('id').primary().notNull();
      collection.string('disk', { length: 255 }).notNull();
      collection.string('key', { length: 512 }).notNull();
      collection.text('filename').notNull();
      collection.string('ext', { length: 32 }).notNull();
      collection.string('mimeType', { length: 255 }).notNull();
      collection.bigInt('size').notNull();
      collection.datetime('createdAt').notNull();
      collection.datetime('updatedAt').notNull();

      collection.index(['disk']);
      collection.index(['disk', 'key']);
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orderAttachments');
  },
});

export default migration;
```

- **N'importez pas `FILE_COLUMNS` dans les migrations** : les migrations sont des instantanés historiques et doivent déclarer chaque colonne explicitement. Lorsque vos requêtes d'exécution ont besoin de l'ensemble complet des colonnes fichier, importez `FILE_COLUMNS` depuis `@nocobase/app-plugin-file/server` (par exemple `select: (s) => s.fields(...FILE_COLUMNS)`). `contentUrl` est calculé dynamiquement lors de la réponse et n'est jamais persisté.
- **Les colonnes métier supplémentaires doivent être nullables ou disposer d'une valeur par défaut** : les endpoints de téléversement n'acceptent pas de champs métier envoyés par le client. Dans les formulaires, téléversez d'abord le fichier pour obtenir son `id`, puis associez-le à l'enregistrement métier lors de la requête d'enregistrement du formulaire.

#### Étape 2 : déclarer et monter des routes protégées pour les pièces jointes

Utilisez `defineFileRepositoryApiRoutes()` pour générer les routes de métadonnées, de téléversement en streaming et d'accès au contenu, puis attachez des gardes d'authentification aux chemins exposés :

```ts
// server/routes/order-attachments.ts
import type { Application } from '@nocobase/app-server/application';
import {
  defineApiRoutes,
  defineRootRoutes,
  type AppRouteContribution,
} from '@nocobase/app-server/router';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import {
  defineFileRepositoryApiRoutes,
  type FileRepositoryApiActions,
} from '@nocobase/app-plugin-file/server';
import { Hono } from 'hono';

const attachmentActions: FileRepositoryApiActions = {
  findMany: { maxLimit: 100 },
  findOne: {},
  deleteOne: {},
  uploadOne: {},
  uploadMany: { maxFiles: 10 },
};

const generatedRoutes = defineFileRepositoryApiRoutes({
  repositories: [
    {
      name: 'orderAttachments',
      collection: 'orderAttachments',
      disk: 'local',
      storagePrefix: 'orders/attachments',
      accessPath: '/uploads/order-attachments',
      accessMode: 'stream',
      policy: {
        read: {
          scope: true,
          fields: [
            'id',
            'filename',
            'ext',
            'mimeType',
            'size',
            'createdAt',
            'updatedAt',
          ],
        },
        // Omettre fields sur create : rejette les métadonnées forgées par le client tout en laissant le chemin d'upload écrire les colonnes gérées
        create: { scope: true },
        update: false,
        delete: { scope: true },
      },
      actions: attachmentActions,
    },
  ],
});

const protectedApiRoutes = defineApiRoutes<Application>(async (app) => {
  const auth = app.container.resolve(authenticationToken);
  const router = new Hono();

  // Montez les gardes uniquement sur les chemins exacts des actions exposées ; n'utilisez jamais router.use('*', ...)
  for (const action of Object.keys(attachmentActions)) {
    router.use(`/orderAttachments/${action}`, auth.required());
  }
  for (const contribution of generatedRoutes) {
    if (contribution.scope === 'api') {
      router.route('/', await contribution.createRouter(app));
    }
  }
  return router;
});

// Lorsque les fichiers sont visibles par tous les membres connectés de l'espace de travail, protégez le préfixe de la route de contenu ;
// si une autorisation par enregistrement est requise, omettez ce bloc et utilisez un endpoint de téléchargement personnalisé
const protectedContentRoutes = defineRootRoutes<Application>(async (app) => {
  const auth = app.container.resolve(authenticationToken);
  const router = new Hono();

  router.use('/uploads/order-attachments/*', auth.required());
  for (const contribution of generatedRoutes) {
    if (contribution.scope === 'root') {
      router.route('/', await contribution.createRouter(app));
    }
  }
  return router;
});

export const orderAttachmentRoutes: readonly AppRouteContribution<Application>[] =
  [protectedApiRoutes, protectedContentRoutes];
```

Après avoir déstructuré `...orderAttachmentRoutes` dans `server/routes/index.ts`, les routes sont prêtes à l'emploi :

- **Routes de téléversement et de contenu** : `POST /api/orderAttachments/uploadOne` et `uploadMany` acceptent `multipart/form-data` (le nom du champ **doit être `file`**) et retournent HTTP `201` avec un `contentUrl` préfixé par le chemin de base. Le contenu des fichiers est servi à `GET /uploads/order-attachments/<uuid>.<ext>` (sans point lorsqu'il n'y a pas d'extension ; si `accessPath` est omis, la valeur par défaut est `/uploads/<name>`, et tout conflit de préfixe lève une erreur au démarrage).
- **Intégration frontend et composants intégrés** : côté client, résolvez `clientFileRepositoryManagerToken` depuis `@nocobase/app-plugin-file/client` pour appeler `manager.repository('orderAttachments')`, et utilisez `useFileUploadLimit(disk?)` pour lire la limite du disque actif. Le modèle par défaut préinstalle les composants de téléversement, de liste et d'aperçu dans `client/extensions/nocobase-file-component-ui/` (prenant en charge les images, les PDF, le texte brut, le Markdown, l'audio/vidéo et le rendu local DOCX / XLSX / PPTX). Conservez les 7 champs d'affichage ci-dessus dans votre politique de lecture ; `disk` et `key` n'ont pas besoin d'être exposés au client.

## Trois limites fondamentales en développement

### Autoriser des pièces jointes privées par enregistrement métier

Les routes générées par `defineFileRepositoryApiRoutes()` ne comportent aucune authentification par défaut, et **`entry.policy` s'applique uniquement à `/api/<name>/<action>`, jamais à la route de contenu `<accessPath>/:file`**.

- **Partagées entre membres connectés** : attachez `auth.required()` à `${accessPath}/*` sur la contribution racine comme illustré ci-dessus (n'utilisez jamais `router.use('*', ...)`, qui intercepterait la SPA et des routes sans rapport).
- **Autorisées selon l'enregistrement métier propriétaire (contrats, factures, etc.)** : **ne montez pas les routes de contenu racine générées** (exportez uniquement `protectedApiRoutes`). Implémentez plutôt un endpoint de téléchargement personnalisé qui vérifie d'abord l'appartenance de l'enregistrement via la politique de données métier, puis redirige idéalement en `302` vers une URL cloud signée valable 5 minutes via `files.getDownloadUrl(record)`, avec repli sur le streaming pour les disques locaux :

```ts
// Dans une route API personnalisée protégée (déjà protégée par auth.required({ scopedKeys: true }) et authz.guard(ORDERS_VIEW))
const orderPolicy = await c.var.authz.policy(ORDERS_VIEW);
const order = await db
  .repository<{ id: string; invoiceFileId?: string | null }>('orders')
  .withPolicy(orderPolicy)
  .findOne({ filter: { id: orderId } });
if (!order || order.invoiceFileId !== fileId) {
  throw new ApiError({ status: 'NOT_FOUND', reason: 'ATTACHMENT_NOT_FOUND', domain: 'orders', message: 'Attachment not found.' });
}

const files = fileManager.repository('orderAttachments', {
  disk: 'local',
  storagePrefix: 'orders/attachments',
  accessPath: '/uploads/order-attachments',
  policy: { read: true, create: false, update: false, delete: false },
});
const record = await files.findOne({ filter: { id: fileId } });
const disk = record ? drive.use(record.disk) : undefined;
if (!record || !disk || !(await disk.exists(record.key))) {
  throw new ApiError({ status: 'NOT_FOUND', reason: 'ATTACHMENT_NOT_FOUND', domain: 'orders', message: 'Attachment not found.' });
}

c.header('Cache-Control', 'private, no-store');
const signedUrl = await files.getDownloadUrl(record);
if (signedUrl) {
  return c.redirect(signedUrl, 302);
}

const encodedName = encodeURIComponent(record.filename).replace(
  /['()*]/g,
  (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
);
const stream = await disk.getStream(record.key);
c.header('Content-Type', record.mimeType || 'application/octet-stream');
c.header('Content-Length', String(record.size));
c.header('X-Content-Type-Options', 'nosniff');
c.header('Content-Security-Policy', "sandbox; default-src 'none'");
c.header('Content-Disposition', `attachment; filename*=UTF-8''${encodedName}`);
return c.body(Readable.toWeb(stream) as ReadableStream<Uint8Array>);
```

Les routes de contenu intégrées incluent également deux mesures de durcissement de la sécurité :

- **Mode `stream` vs `redirect`** : le mode par défaut `accessMode: 'stream'` diffuse les fichiers depuis le serveur avec les en-têtes de sécurité appropriés. `accessMode: 'redirect'` ne redirige vers une URL signée valable 5 minutes que pour les disques S3 / OSS capables d'imposer `Content-Disposition: attachment` ; les pilotes locaux `fs` et personnalisés basculent automatiquement sur le streaming afin qu'aucun fichier HTML / SVG téléversé ne puisse s'exécuter sous votre origine ou votre domaine de stockage.
- **Vérification stricte du préfixe et de l'enregistrement** : `storagePrefix` vaut `'objects'` par défaut (passez `''` pour la racine du disque) et doit provenir d'une configuration serveur statique de confiance ; ne le construisez jamais à partir de paramètres de requête. Les routes de contenu ne servent que les enregistrements pour lesquels `record.disk === entry.disk` et `record.key` correspond strictement à `<storagePrefix>/<id>.<ext>`.

### Limites de taille, de quantité et de type de téléversement

- **Limites par disque et par action** : sans configuration spécifique, la limite par fichier par défaut est de **`20` MiB** (`drive.disks.<disk>.maxFileSizeMb`). Les options `uploadOne.maxSize` / `uploadMany.maxSize` au niveau de l'action (en octets) ont la priorité, et `uploadMany.maxFiles` vaut `20` par défaut. Tout dépassement interrompt immédiatement le streaming et retourne `413 FILE_TOO_LARGE`, `413 BODY_TOO_LARGE` ou `400 TOO_MANY_FILES`. Les écritures directes côté serveur contournent les contrôles HTTP : appelez d'abord `assertFileUploadSize(file, drive.getUploadLimit(disk))`.
- **La politique d'écriture s'exécute avant la lecture du corps de la requête** : si `policy` est une fonction `(principal) => RepositoryPolicy` et qu'aucun principal n'est résolu, ou si `policy.create === false`, la route retourne `403 PRINCIPAL_REQUIRED` / `403 WRITE_FORBIDDEN` avant même de lire les octets téléversés. Le chemin de téléversement hérite de `create.scope` et `create.defaults` (par exemple pour renseigner automatiquement `ownerId`) et remplace les champs modifiables par `FILE_COLUMNS`.
- **Aucune liste blanche MIME ni analyse antivirus intégrée** : le plugin assainit les noms de fichiers et valide la syntaxe `MIME` (avec repli vers `application/octet-stream` si invalide), mais **n'applique pas de liste blanche MIME, ne réalise pas de détection par octets magiques (magic-byte sniffing) et n'effectue aucune analyse antivirus**. Les endpoints limités à certains types de fichiers doivent vérifier explicitement les en-têtes binaires et extensions dès l'entrée.
- **Aligner les limites de corps du reverse proxy** : après avoir augmenté `maxFileSizeMb`, augmentez en conséquence `client_max_body_size` dans Nginx / Ingress (en prévoyant une marge pour le surcoût d'encapsulation multipart).

### Nettoyage transactionnel en cas d'annulation et fichiers orphelins

Lorsque le téléversement d'un fichier et la mise à jour d'une table métier doivent s'effectuer dans une même transaction de base de données, transmettez au Repository de fichiers le handle de transaction **le plus externe** `tx` :

```ts
// server/services/attach-order-invoice.ts
import type { Application } from '@nocobase/app-server/application';
import { driveManagerToken } from '@nocobase/app-server/drive';
import {
  assertFileUploadSize,
  serverFileRepositoryManagerToken,
} from '@nocobase/app-plugin-file/server';
import { databaseManagerToken } from '@nocobase/db';

export async function attachOrderInvoice(
  app: Application,
  orderId: string,
  file: File,
): Promise<string> {
  const db = app.container.resolve(databaseManagerToken);
  const drive = app.container.resolve(driveManagerToken);
  const fileManager = app.container.resolve(serverFileRepositoryManagerToken);

  assertFileUploadSize(file, drive.getUploadLimit('local'));

  return db.transaction(async (tx) => {
    const files = fileManager.repository('orderAttachments', {
      disk: 'local',
      storagePrefix: 'orders/attachments',
      accessPath: '/uploads/order-attachments',
      policy: { read: true, create: true, update: false, delete: false },
      transaction: tx,
    });

    // Si une écriture ultérieure en base provoque un rollback, afterRollback vérifie et supprime automatiquement l'objet téléversé
    const { record } = await files.uploadOne({ file });
    await tx.repository('orders').updateOne({
      filter: { id: orderId },
      values: { invoiceFileId: record.id },
    });
    return record.id;
  });
}
```

- **Rollback transactionnel vs compensation hors transaction** : passez toujours le handle `tx` le plus externe (ne passez pas un savepoint imbriqué, et n'interceptez pas une erreur de téléversement pour valider ensuite la transaction externe). Si le nettoyage échoue pendant le rollback, la couche transactionnelle intercepte l'erreur du callback et journalise un avertissement sans masquer l'erreur d'annulation d'origine. À l'inverse, les **téléversements hors transaction** effectuent une suppression compensatoire synchrone lorsque l'écriture en base échoue, en levant `FileRepositoryError` (`FILE_CLEANUP_FAILED` / `FILE_COMMIT_UNCERTAIN`) en cas d'échec du nettoyage ou de la vérification du commit.
- **Supprimer les métadonnées ne supprime pas les objets physiques** : appeler `deleteOne` / `deleteMany` supprime uniquement les lignes en base de données tout en laissant les objets sous-jacents intacts. De même, les utilisateurs qui téléversent des fichiers puis annulent l'envoi du formulaire laissent des fichiers orphelins ; gérez le nettoyage physique par une tâche planifiée avec une fenêtre de rétention.
- **Changer `disk` ou `storagePrefix` ne migre pas les objets existants** : les modifications n'affectent que les nouveaux fichiers téléversés. Après modification de `storagePrefix`, la route de contenu par défaut ne reconnaît plus les enregistrements utilisant l'ancien préfixe ; migrez donc conjointement les objets et les valeurs `key` des enregistrements.

## Configuration en production et intégration opérationnelle

### Configurer le stockage compatible S3 et Alibaba Cloud OSS

Le modèle par défaut utilise `defineDriveConfig()` dans `server/config/drive.ts` pour déclarer le disque protégé `local` (situé dans `paths.storage()`, redirigeable via `APP_STORAGE_DIR`) et masquer automatiquement les champs secrets. Les pilotes Amazon S3 (incluant les services compatibles tels que MinIO, Cloudflare R2 et Tencent Cloud COS) ainsi que le pilote natif Alibaba Cloud OSS sont intégrés à `@nocobase/drive`, sans qu'aucun plugin commercial de stockage ne soit requis.

> [!IMPORTANT]
> `drive.disks.*` ne dispose **d'aucune correspondance intégrée de variables d'environnement `DRIVE_*`, `S3_*` ou `OSS_*`, et `config.yml` à la racine de l'application n'évalue pas automatiquement `${VAR}`**. Les modifications dans `config.yml` ou `server/config/drive.ts` nécessitent un redémarrage ; celles enregistrées dans **System settings › File storage** s'appliquent immédiatement. En production, privilégiez les rôles IAM ou ECS RAM ; placez les identifiants statiques dans des fichiers de configuration de déploiement protégés ou dans le magasin de configuration chiffré, et ne les validez jamais dans le contrôle de version.

```yaml
# config.yml (à la racine de l'application)
drive:
  default: ordersS3
  disks:
    # local hérite de server/config/drive.ts ; surchargez uniquement les champs nécessaires et évitez d'écraser location par un chemin relatif
    local:
      maxFileSizeMb: 20

    # AWS S3 (omettre credentials utilise automatiquement la chaîne d'identifiants par défaut du SDK AWS / le rôle IAM)
    ordersS3:
      driver: s3
      bucket: acme-orders-attachments
      region: us-east-1
      visibility: private
      supportsACL: false
      maxFileSizeMb: 50
      # Ajoutez si nécessaire pour les services compatibles S3 tels que MinIO, Cloudflare R2 ou Tencent Cloud COS :
      # endpoint: https://s3.example.com
      # forcePathStyle: true
      # credentials:
      #   accessKeyId: your-access-key-id
      #   secretAccessKey: your-secret-access-key

    # Alibaba Cloud OSS natif (rôle ECS RAM recommandé, ou clés statiques exclusivement)
    ordersOss:
      driver: oss
      region: oss-cn-hangzhou
      bucket: acme-orders-cn
      internal: false
      visibility: private
      supportsACL: false
      timeout: 600000
      maxFileSizeMb: 50
      credentials:
        provider: aliyun-ecs-ram-role
        # roleName: your-ecs-ram-role
      # Mode clés statiques (strictement exclusif avec provider ; ne peuvent pas être mélangés) :
      # credentials:
      #   accessKeyId: your-access-key-id
      #   accessKeySecret: your-access-key-secret
```

Options clés et pièges des trois pilotes intégrés :

| Pilote | Champs requis | Paramètres courants et pièges |
| --- | --- | --- |
| `fs` | `location`, `visibility` | `url` ne sert qu'à construire des liens publics pour `getUrl()` ; il ne monte aucun serveur de fichiers statiques et ne prend pas en charge `getSignedUrl()`. Un disque `fs` ajouté depuis la page des paramètres utilise toujours `storage/uploads/<name>`, qui ne peut pas chevaucher le répertoire d'un autre disque ; configurez les volumes externes montés dans `config.yml` ou en configuration code. |
| `s3` | `bucket`, `region`, `visibility` | Les buckets dont les ACL objet sont désactivées doivent explicitement définir `supportsACL: false`. `cdnUrl` n'affecte que les URL publiques et ne modifie pas les URL signées. Omettre `credentials` utilise la chaîne d'identifiants par défaut du SDK AWS / le rôle IAM. |
| `oss` | `region`, `bucket`, `visibility`, `credentials` | `region` doit respecter le format `oss-<region>`. `credentials` est obligatoire et strictement exclusif entre `{ accessKeyId, accessKeySecret }` (attention au nom du champ) et `{ provider: 'aliyun-ecs-ram-role', roleName? }`. Un `domain` personnalisé doit être une origine `https://` sans chemin (prioritaire sur `internal`). |

**Remarque sur les clusters multi-instances** : les répertoires locaux sont isolés entre réplicas de conteneurs et nœuds de cluster. Les clusters de production doivent utiliser `s3`, `oss` ou un volume monté partagé, et vérifier si des expositions de fichiers métier codent encore en dur `disk: 'local'` (mettre à jour `drive.default` ne surcharge pas un `disk` explicite ; conservez les anciennes définitions de disque tant que les objets historiques ne sont pas migrés).

### Sujets avancés optionnels : déclaration d'usage, routes d'administration et pilotes personnalisés

- **Déclarer des tables de fichiers personnalisées dans les paramètres système** : les tables exposées via `defineFileRepositoryApiRoutes()` apparaissent automatiquement dans **Paramètres système › Données et fichiers › Stockage de fichiers**. Ne les enregistrez manuellement dans `ServiceProvider.boot()` que lorsqu'un module métier gère sa propre table de fichiers :

```ts
// Dans ServiceProvider.boot()
if (this.app.container.has(serverFileRepositoryManagerToken)) {
  this.app.container.resolve(serverFileRepositoryManagerToken).registerUsage({
    id: 'orders.invoices',
    title: 'Factures de commande',
    collection: 'orderAttachments',
    disk: { default: true }, // Prend en charge { name: 'ordersS3' }, { default: true } ou { config: 'orders.disk' }
    download: 'authenticated', // 'authenticated' | 'public'
  });
}
```

La table de fichiers doit comporter un champ `disk` contenant le nom du disque et un champ `size` en octets ; sinon, ses fichiers ne peuvent pas être comptabilisés et aucun disque ajouté depuis la page des paramètres ne peut être supprimé. Une fois la fonctionnalité enregistrée, un disque ne peut pas être supprimé depuis la page des paramètres tant qu'elle y écrit encore ou que des fichiers y restent stockés. Si les clés d'objet ne sont pas dans un champ `key`, indiquez le champ avec `objectKey: { field, prefix }`.

Si un paramètre de votre plugin stocke un nom de disque, déclarez la référence afin que le disque nommé ne puisse pas non plus être supprimé. Les chemins dans `fields` sont relatifs à la section de configuration : écrivez `disk` pour un champ de premier niveau et `'artifacts.disk'` pour un champ imbriqué, sans le nom de la section.

```ts
defineAppConfig({
  fields: { disk: { type: 'string', references: 'drive.disks' } },
  // ...
});
```

- **Désactiver ou éjecter les routes d'administration** : la page intégrée de gestion du stockage (`/settings/file-storage`) et ses endpoints permettant de consulter, vérifier et modifier les disques sont enregistrés automatiquement lorsque les plugins d'authentification et d'autorisation sont tous deux activés (consultez [Stockage de fichiers](../../../manual/foundation/file-storage.md) dans le manuel utilisateur pour les permissions et la gestion). Pour désactiver ces endpoints, utilisez `createFileServerPlugin({ storageManagementRoutes: false })` dans `server/plugins.ts`. Pour personnaliser la page ou les endpoints, exécutez `pnpm nocobase plugin eject file`.
- **Stockage personnalisé** : pour un disque unique dont les paramètres restent dans le code, fournissez sous `disks` dans `server/config/drive.ts` une fonction fabrique synchrone sans argument retournant un `DriverContract` ; la page des paramètres l'affiche en lecture seule. Pour permettre aux administrateurs d'ajouter ce type de stockage depuis la page, définissez un pilote dans un plugin : déclarez sa configuration avec `defineDriveDriverVariant()` et ajoutez-la à `configVariants` du plugin serveur, puis enregistrez le pilote dans `boot()` via `driveDriversToken`, tous deux importés depuis `@nocobase/app-server/drive`. La page génère le formulaire à partir des `fields` du pilote. Pour fournir votre propre icône ou formulaire, enregistrez-le également avec `clientDriveDriversToken` depuis `@nocobase/app-plugin-file/client`.

## Documentation associée

- Guide admin pour la gestion des disques, le suivi d’usage et les tests de connectivité : [Manuel › Stockage de fichiers](../../../manual/foundation/file-storage.md)
- Protéger les routes de téléversement et téléchargement privé avec authentification et autorisation : [Routes](routes.md), [Autorisation](authorization.md)
- Écrire les migrations de tables de fichiers et gérer le nettoyage en cas de rollback : [Migrations de base de données](../database/migrations.md), [Transactions](../database/transactions.md)
- Configuration de `drive.disks.*`, masquage des secrets et stockage partagé multi-instances : [Configuration](configuration.md), [Déploiement](../deployment.md)
