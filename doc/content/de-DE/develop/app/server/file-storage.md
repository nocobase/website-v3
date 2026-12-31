---
title: Dateispeicher
metaDescription: "Verwenden Sie @nocobase/drive (lokale, S3- und Alibaba-Cloud-OSS-Datenträger) sowie @nocobase/app-plugin-file (Geschäfts-Dateitabellen, Streaming-Uploads, private Downloads, Transaktions-Rollback-Bereinigung und Produktionskonfiguration) auf dem NocoBase-3-Server."
---

NocoBase 3 unterteilt den Dateispeicher in zwei Schichten. Die untere Schicht, `@nocobase/drive` (zusammen mit `@nocobase/app-server/drive`), abstrahiert Unterschiede zwischen lokalen Dateisystemen, S3-kompatiblem Objektspeicher und Alibaba Cloud OSS und stellt das Container-Singleton `driveManagerToken` bereit. Darauf aufbauend liefert das integrierte Plugin `@nocobase/app-plugin-file` Repositories für Geschäfts-Dateitabellen, Streaming-Upload- und Inhalts-Download-Routen, Upload-Limits pro Datenträger sowie die Bereinigung bei Transaktions-Rollbacks.

Die Standardvorlage registriert `DriveProvider` bereits in `server/app.ts`, vorkonfiguriert in `server/config/drive.ts` den privaten lokalen Datenträger `local` (mit Verweis auf `paths.storage()`) und registriert `@nocobase/app-plugin-file/server` in `server/plugins.ts`. **In der lokalen Entwicklung können Sie ohne zusätzliche Konfiguration direkt Objekte lesen und schreiben oder geschäftliche Anhang-Endpoints einbinden.**

> [!TIP]
> Zum Hinzufügen, Ändern und Prüfen von Datenträgern sowie zum Einsehen von Nutzungsstatistiken in der Konsole siehe [Dateispeicher](../../../manual/foundation/file-storage.md) im Benutzerhandbuch. Zur Entscheidung zwischen kleinen Binärspalten und dedizierten Dateitabellen siehe [Collections und Felder](../database/collections.md). Für Anforderungen an gemeinsamen Speicher bei mehreren Instanzen siehe [Deployment](../deployment.md).

## Zuständigkeiten und Wahl der Schicht

| Aspekt | Untere Treiberschicht (`@nocobase/drive`) | Geschäftsdateischicht (`@nocobase/app-plugin-file`) |
| --- | --- | --- |
| Ideal für | Direktes Lesen und Schreiben von Rohobjekten ohne dedizierte Dateitabelle, z. B. temporäre Berichtsexporte oder Build-Artefakte | Geschäftsanhänge, Avatare, Rechnungen und Verträge, die eine Metadatentabelle, HTTP-Uploads und Browser-Vorschau erfordern |
| Zentrale Einstiegspunkte | `driveManagerToken` | `serverFileRepositoryManagerToken`, `defineFileRepositoryApiRoutes` |
| Metadaten und Routen | Schreibt keine Datenbankeinträge und stellt keine HTTP-Routen bereit | Verwaltet eigenständige Dateitabellen pro Fachdomäne und erzeugt automatisch Upload-, Abfrage- und Inhalts-Download-Routen |
| Limits und Konsistenz | Bietet `getUploadLimit(disk)` zum Abfragen von Limits; direkte Schreibvorgänge durchlaufen keine HTTP-Größenprüfungen | Streaming-Multipart-Größen- und Anzahlprüfungen, Kompensation bei Upload-Fehlern und transaktionale `afterRollback`-Bereinigung |

## Schnellstart

### Szenario 1: Rohobjekte direkt lesen und schreiben (`@nocobase/drive`)

Wenn Sie lediglich Rohdateien ohne Metadatentabelle lesen und schreiben möchten, lösen Sie `driveManagerToken` aus dem Container auf und rufen Sie `drive.use(diskName?)` auf, um eine Datenträgerinstanz zu erhalten:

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
  const disk = drive.use(); // Verwendet drive.default bei Weglassen (in der Standardvorlage: local)
  const key = `reports/${reportDate}.csv`;

  await disk.put(key, csvContent, { contentType: 'text/csv; charset=utf-8' });
  return disk.getBytes(key);
}
```

- **Objektschlüssel müssen relativ zum Datenträger-Stammverzeichnis sein**: Übergeben Sie relative Pfade wie `reports/2026-09-10.csv`, niemals absolute Betriebssystempfade, vollständige URLs oder vorab URL-kodierte Pfade.
- **Wiederverwendung von Singletons und Umgehung des File-Plugins**: `drive.use(name)` erzeugt bei der ersten Verwendung eine Treiberinstanz und cached sie, bis sich die Einstellungen dieses Datenträgers ändern. Direkte Schreibvorgänge legen weder Datei-Metadatensätze an noch setzen sie die Upload-Limits des File-Plugins durch.
- **Datenträger können sich im laufenden Betrieb ändern**: Rufen Sie `drive.use()` bei jeder Operation neu auf und speichern Sie weder eine Datenträgerinstanz noch den Namen des Standarddatenträgers in einem Service-Feld. Speichern Sie den Namen des Datenträgers zusammen mit dem Objektschlüssel und öffnen Sie den aufgezeichneten Datenträger beim Lesen mit `useRecorded()`. Hat eine andere Instanz diesen Datenträger gerade erst hinzugefügt, lädt `useRecorded()` die Konfiguration zunächst einmal neu. Rufen Sie die Methode nicht innerhalb einer Datenbanktransaktion auf.

```ts
const name = app.config.get<AppDriveConfig>('drive')!.default;
await drive.use(name).put(key, content);
// Speichern Sie { disk: name, key } zusammen mit Ihrem Geschäftsdatensatz

const disk = await drive.useRecorded(record.disk);
const stream = await disk.getStream(record.key);
```

### Szenario 2: Geschäftsanhänge hochladen und herunterladen (`@nocobase/app-plugin-file`)

`@nocobase/app-plugin-file` führt pro Fachdomäne eine eigene Dateitabelle, statt alle Anhänge der gesamten Anwendung in einer globalen Tabelle zu vermischen. Zwei Schritte decken den vollständigen Ablauf ab:

#### Schritt 1: Migration für die Geschäfts-Dateitabelle erstellen

Legen Sie unter `database/main/migrations/` eine Migration an, die die 9 Standardspalten explizit deklariert und bei Bedarf Indizes ergänzt:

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

- **Importieren Sie `FILE_COLUMNS` nicht in Migrationen**: Migrationen sind historische Momentaufnahmen und müssen jede Spalte explizit deklarieren. Wenn Laufzeitabfragen den vollständigen Satz der Dateispalten benötigen, importieren Sie `FILE_COLUMNS` aus `@nocobase/app-plugin-file/server` (zum Beispiel `select: (s) => s.fields(...FILE_COLUMNS)`). `contentUrl` wird bei der Antwort dynamisch abgeleitet und niemals persistiert.
- **Zusätzliche Fachspalten müssen nullable sein oder Standardwerte besitzen**: Upload-Endpoints akzeptieren keine fachlichen Client-Felder. In Formularabläufen laden Sie zuerst die Datei hoch, um die Datei-`id` zu erhalten, und verknüpfen sie anschließend beim Speichern des Formulars mit dem Geschäftsdatensatz.

#### Schritt 2: Geschützte Anhang-Routen deklarieren und einbinden

Verwenden Sie `defineFileRepositoryApiRoutes()`, um Metadaten-, Streaming-Upload- und Inhaltsrouten zu erzeugen, und versehen Sie die freigegebenen Pfade mit Authentifizierungs-Guards:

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
        // fields bei create weglassen: weist gefälschte Client-Metadaten ab, während der Upload-Pfad verwaltete Dateispalten schreibt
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

  // Guards nur auf den exakten Pfaden der freigegebenen Aktionen einhängen; niemals router.use('*', ...) verwenden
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

// Wenn Dateien für angemeldete Workspace-Mitglieder sichtbar sind, das Inhaltsrouten-Präfix schützen;
// ist eine Autorisierung pro Datensatz erforderlich, diesen Block weglassen und stattdessen einen eigenen Download-Endpoint bauen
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

Nachdem Sie `...orderAttachmentRoutes` in `server/routes/index.ts` eingebunden haben, sind die Routen einsatzbereit:

- **Upload- und Inhaltsrouten**: `POST /api/orderAttachments/uploadOne` und `uploadMany` akzeptieren `multipart/form-data` (der Feldname **muss `file` lauten**) und liefern HTTP `201` mit einer `contentUrl` inklusive Basis-Pfadpräfix zurück. Dateiinhalte werden unter `GET /uploads/order-attachments/<uuid>.<ext>` ausgeliefert (ohne Punkt, wenn keine Dateiendung vorliegt; ohne Angabe von `accessPath` gilt standardmäßig `/uploads/<name>`, und Präfix-Konflikte führen beim Start zu einem Fehler).
- **Frontend-Integration und integrierte Komponenten**: Lösen Sie auf dem Client `clientFileRepositoryManagerToken` aus `@nocobase/app-plugin-file/client` auf, um `manager.repository('orderAttachments')` aufzurufen, und nutzen Sie `useFileUploadLimit(disk?)`, um das aktive Datenträgerlimit auszulesen. Die Standardvorlage bringt Upload-, Listen- und Vorschaukomponenten unter `client/extensions/nocobase-file-component-ui/` mit (mit Unterstützung für Bilder, PDF, Klartext, Markdown, Audio/Video sowie lokales Rendering von DOCX, XLSX und PPTX). Behalten Sie die 7 oben genannten Anzeigefelder in Ihrer Lesepolicy bei; `disk` und `key` müssen nicht an den Client ausgeliefert werden.

## Drei zentrale Entwicklungsgrenzen

### Private Anhänge pro Geschäftsdatensatz autorisieren

Von `defineFileRepositoryApiRoutes()` erzeugte Routen besitzen standardmäßig keine Authentifizierung, und **`entry.policy` gilt ausschließlich für `/api/<name>/<action>`, nicht für die Inhaltsroute `<accessPath>/:file`**.

- **Für angemeldete Mitglieder gemeinsam nutzbar**: Hängen Sie wie oben gezeigt `auth.required()` auf `${accessPath}/*` am Root-Beitrag ein (verwenden Sie niemals `router.use('*', ...)`, da dies die SPA und fremde Routen abfängt).
- **Autorisierung pro zugehörigem Geschäftsdatensatz (etwa Verträge oder Rechnungen)**: **Binden Sie die generierten Root-Inhaltsrouten nicht ein** (exportieren Sie ausschließlich `protectedApiRoutes`). Implementieren Sie stattdessen einen eigenen Download-Endpoint, der zuerst die Datensatzzugehörigkeit anhand der fachlichen Datenpolicy prüft, dann bevorzugt per `302` auf eine 5 Minuten gültige signierte Cloud-URL über `files.getDownloadUrl(record)` weiterleitet und bei lokalen Datenträgern auf Streaming zurückfällt:

```ts
// In einer eigenen geschützten API-Route (bereits abgesichert durch auth.required({ scopedKeys: true }) und authz.guard(ORDERS_VIEW))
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

Integrierte Inhaltsrouten beinhalten darüber hinaus zwei Sicherheitsmaßnahmen:

- **`stream`- vs. `redirect`-Modus**: Der Standardmodus `accessMode: 'stream'` streamt Dateien über den Server inklusive Sicherheits-Headern. `accessMode: 'redirect'` leitet nur bei S3-/OSS-Datenträgern, die `Content-Disposition: attachment` erzwingen können, auf eine 5 Minuten gültige signierte URL weiter; lokales `fs` und eigene Treiber fallen automatisch auf Streaming zurück, damit hochgeladene HTML- oder SVG-Dateien niemals unter Ihrer Origin- oder Speicher-Domain ausgeführt werden können.
- **Strikte Präfix- und Datensatzprüfung**: `storagePrefix` lautet standardmäßig `'objects'` (übergeben Sie `''` für das Datenträger-Stammverzeichnis) und muss eine vertrauenswürdige statische Serverkonfiguration sein; bauen Sie es niemals aus Anfrageparametern zusammen. Inhaltsrouten liefern ausschließlich Datensätze aus, bei denen `record.disk === entry.disk` gilt und `record.key` exakt `<storagePrefix>/<id>.<ext>` entspricht.

### Grenzen für Upload-Größe, Anzahl und Dateitypen

- **Limits pro Datenträger und pro Aktion**: Ohne Konfiguration beträgt das Standardlimit pro Datei **`20` MiB** (`drive.disks.<disk>.maxFileSizeMb`). Aktionsbezogene Angaben wie `uploadOne.maxSize` / `uploadMany.maxSize` (in Bytes) haben Vorrang, und `uploadMany.maxFiles` beträgt standardmäßig `20`. Bei Überschreitung wird das Streaming sofort abgebrochen und `413 FILE_TOO_LARGE`, `413 BODY_TOO_LARGE` oder `400 TOO_MANY_FILES` zurückgegeben. Direkte serverseitige Schreibvorgänge umgehen HTTP-Guards; rufen Sie daher zuvor `assertFileUploadSize(file, drive.getUploadLimit(disk))` auf.
- **Prüfung der Schreibpolicy vor dem Lesen des Request-Bodys**: Ist `policy` eine Funktion `(principal) => RepositoryPolicy` und lässt sich kein Principal auflösen, oder gilt `policy.create === false`, antwortet die Route mit `403 PRINCIPAL_REQUIRED` bzw. `403 WRITE_FORBIDDEN`, noch bevor hochgeladene Bytes gelesen werden. Der Upload-Pfad übernimmt `create.scope` und `create.defaults` (etwa zum automatischen Setzen von `ownerId`) und ersetzt die beschreibbaren Felder durch `FILE_COLUMNS`.
- **Keine integrierte MIME-Allowlist und kein Virenscan**: Das Plugin bereinigt Dateinamen und validiert die `MIME`-Syntax (mit Fallback auf `application/octet-stream` bei ungültigen Werten), **erzwingt jedoch keine MIME-Allowlist, führt kein Magic-Byte-Sniffing durch und scannt nicht auf Viren**. Endpoints, die auf bestimmte Dateitypen beschränkt sind, müssen Datei-Header und Dateiendungen am Eingang explizit validieren.
- **Body-Limits im Reverse-Proxy abgleichen**: Wenn Sie `maxFileSizeMb` erhöhen, passen Sie `client_max_body_size` in Nginx bzw. Ingress entsprechend an (inklusive Puffer für den Multipart-Framing-Overhead).

### Bereinigung bei Transaktions-Rollbacks und verwaiste Dateien

Wenn der Upload einer Datei und das Aktualisieren einer Geschäftstabelle in derselben Datenbanktransaktion erfolgen müssen, übergeben Sie das **äußerste** Transaktions-Handle `tx` an das Datei-Repository:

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

    // Löst ein nachfolgender DB-Schreibvorgang ein Rollback aus, prüft und löscht afterRollback das hochgeladene Objekt automatisch
    const { record } = await files.uploadOne({ file });
    await tx.repository('orders').updateOne({
      filter: { id: orderId },
      values: { invoiceFileId: record.id },
    });
    return record.id;
  });
}
```

- **Transaktionales Rollback vs. nicht-transaktionale Kompensation**: Übergeben Sie immer das äußerste `tx` (keinen verschachtelten Savepoint, und fangen Sie keinen Upload-Fehler ab, um die äußere Transaktion trotzdem zu committen). Schlägt die Bereinigung während eines Rollbacks fehl, fängt die Datenbank-Transaktionsschicht den Callback-Fehler ab und protokolliert eine Warnung, ohne den ursprünglichen Rollback-Fehler zu überdecken. Im Gegensatz dazu führen **nicht-transaktionale Uploads** bei einem Datenbank-Schreibfehler eine synchrone kompensierende Löschung durch und werfen `FileRepositoryError` (`FILE_CLEANUP_FAILED` / `FILE_COMMIT_UNCERTAIN`), falls Bereinigung oder Commit-Prüfung fehlschlagen.
- **Löschen von Metadaten löscht keine physischen Objekte**: `deleteOne` / `deleteMany` entfernt lediglich Datenbankzeilen und lässt die zugrunde liegenden Objekte unberührt. Ebenso hinterlassen Benutzer, die Dateien hochladen und anschließend das Formular abbrechen, verwaiste Dateien; übernehmen Sie die physische Bereinigung über einen geplanten Hintergrundjob mit Aufbewahrungsfenster.
- **Ändern von `disk` oder `storagePrefix` migriert keine bestehenden Objekte**: Änderungen gelten ausschließlich für neu hochgeladene Dateien. Nach einer Änderung von `storagePrefix` findet die Standard-Inhaltsroute keine Datensätze mit dem alten Präfix mehr – migrieren Sie daher die Objekte und aktualisieren Sie die `key`-Werte der Datensätze gemeinsam.

## Produktionskonfiguration und betriebliche Integration

### S3-kompatiblen Speicher und Alibaba Cloud OSS konfigurieren

Die Standardvorlage nutzt `defineDriveConfig()` in `server/config/drive.ts`, um den geschützten Datenträger `local` (unter `paths.storage()`, umlenkbar über `APP_STORAGE_DIR`) zu deklarieren und sensible Felder automatisch zu schwärzen. Sowohl der Treiber für Amazon S3 (einschließlich kompatibler Dienste wie MinIO, Cloudflare R2 und Tencent Cloud COS) als auch der native Treiber für Alibaba Cloud OSS sind direkt in `@nocobase/drive` enthalten – es wird kein kommerzielles Speicher-Plugin benötigt.

> [!IMPORTANT]
> Für `drive.disks.*` existieren **keine integrierten Umgebungsvariablen-Zuordnungen wie `DRIVE_*`, `S3_*` oder `OSS_*`, und `config.yml` im Stammverzeichnis der Anwendung expandiert `${VAR}` nicht automatisch**. Änderungen in `config.yml` oder `server/config/drive.ts` erfordern einen Neustart; Änderungen, die unter **System settings › File storage** gespeichert werden, greifen sofort. Bevorzugen Sie in Produktion IAM-Rollen oder ECS-RAM-Rollen; legen Sie statische Zugangsdaten in geschützten Deployment-Konfigurationsdateien oder im verschlüsselten Konfigurationsspeicher ab und committen Sie sie niemals in die Versionskontrolle.

```yaml
# config.yml (im Stammverzeichnis der Anwendung)
drive:
  default: ordersS3
  disks:
    # local erbt aus server/config/drive.ts; überschreiben Sie nur benötigte Felder und vermeiden Sie es, location mit einem relativen Pfad zu überschreiben
    local:
      maxFileSizeMb: 20

    # AWS S3 (ohne credentials wird automatisch die Standard-Credential-Chain des AWS SDK / IAM-Rolle verwendet)
    ordersS3:
      driver: s3
      bucket: acme-orders-attachments
      region: us-east-1
      visibility: private
      supportsACL: false
      maxFileSizeMb: 50
      # Bei Bedarf für S3-kompatible Dienste wie MinIO, Cloudflare R2 oder Tencent Cloud COS ergänzen:
      # endpoint: https://s3.example.com
      # forcePathStyle: true
      # credentials:
      #   accessKeyId: your-access-key-id
      #   secretAccessKey: your-secret-access-key

    # Natives Alibaba Cloud OSS (ECS RAM Role empfohlen oder ausschließlich statische Schlüssel)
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
      # Modus mit statischen Schlüsseln (schließt sich strikt mit provider aus; nicht mischbar):
      # credentials:
      #   accessKeyId: your-access-key-id
      #   accessKeySecret: your-access-key-secret
```

Wichtige Optionen und Fallstricke der drei integrierten Treiber:

| Treiber | Pflichtfelder | Häufige Einstellungen und Fallstricke |
| --- | --- | --- |
| `fs` | `location`, `visibility` | `url` erzeugt lediglich öffentliche Links für `getUrl()`; es bindet keine Auslieferung statischer Dateien ein und unterstützt `getSignedUrl()` nicht. Ein auf der Einstellungsseite hinzugefügter `fs`-Datenträger verwendet immer `storage/uploads/<name>`, das sich nicht mit dem Verzeichnis eines anderen Datenträgers überschneiden darf; konfigurieren Sie extern gemountete Volumes in `config.yml` oder in der Code-Konfiguration. |
| `s3` | `bucket`, `region`, `visibility` | Buckets mit deaktivierten Objekt-ACLs müssen explizit `supportsACL: false` setzen. `cdnUrl` wirkt sich nur auf öffentliche URLs aus und verändert signierte URLs nicht. Das Weglassen von `credentials` greift auf die Standard-Credential-Chain des AWS SDK bzw. die IAM-Rolle zurück. |
| `oss` | `region`, `bucket`, `visibility`, `credentials` | `region` muss das Format `oss-<region>` verwenden. `credentials` ist erforderlich und schließt `{ accessKeyId, accessKeySecret }` (Feldname beachten) sowie `{ provider: 'aliyun-ecs-ram-role', roleName? }` strikt gegenseitig aus. Eine eigene `domain` muss eine pfadlose `https://`-Origin sein (hat Vorrang vor `internal`). |

**Hinweis für Multi-Instanz-Cluster**: Lokale Verzeichnisse sind zwischen Container-Replikaten und Cluster-Knoten isoliert. Produktive Cluster sollten `s3`, `oss` oder ein gemeinsam gemountetes Volume verwenden; prüfen Sie zudem, ob geschäftliche Datei-Exposures noch `disk: 'local'` fest verdrahten (das Ändern von `drive.default` überschreibt kein explizites `disk`; behalten Sie alte Datenträgerdefinitionen bei, bis historische Objekte migriert sind).

### Optionale vertiefende Themen: Nutzungsregistrierung, Verwaltungsrouten und eigene Treiber

- **Eigene Dateitabellen in den Systemeinstellungen registrieren**: Über `defineFileRepositoryApiRoutes()` bereitgestellte Dateitabellen werden automatisch unter **System settings › Data & files › File storage** registriert. Registrieren Sie nur dann manuell in `ServiceProvider.boot()`, wenn ein Fachmodul seine Dateitabelle selbst verwaltet:

```ts
// In ServiceProvider.boot()
if (this.app.container.has(serverFileRepositoryManagerToken)) {
  this.app.container.resolve(serverFileRepositoryManagerToken).registerUsage({
    id: 'orders.invoices',
    title: 'Auftragsrechnungen',
    collection: 'orderAttachments',
    disk: { default: true }, // Unterstützt { name: 'ordersS3' }, { default: true } oder { config: 'orders.disk' }
    download: 'authenticated', // 'authenticated' | 'public'
  });
}
```

Die Dateitabelle benötigt ein Feld `disk` mit dem Namen des Datenträgers und ein Feld `size` in Bytes; andernfalls können ihre Dateien nicht gezählt werden, und kein über die Einstellungsseite hinzugefügter Datenträger lässt sich löschen. Nach der Registrierung lässt sich ein Datenträger auf der Einstellungsseite nicht löschen, solange die Funktion noch darauf schreibt oder noch Dateien darauf liegen. Liegen Objektschlüssel nicht im Feld `key`, geben Sie das Feld über `objectKey: { field, prefix }` an.

Wenn eine Einstellung Ihres Plugins einen Datenträgernamen speichert, deklarieren Sie die Referenz, damit der benannte Datenträger ebenfalls nicht gelöscht werden kann. Pfade in `fields` sind relativ zum Konfigurationsabschnitt: Schreiben Sie `disk` für ein Feld auf oberster Ebene und `'artifacts.disk'` für ein verschachteltes Feld, jeweils ohne den Namen des Abschnitts.

```ts
defineAppConfig({
  fields: { disk: { type: 'string', references: 'drive.disks' } },
  // ...
});
```

- **Verwaltungsrouten deaktivieren oder per Eject übernehmen**: Die integrierte Speicherverwaltungsseite (`/settings/file-storage`) sowie ihre Endpoints zum Anzeigen, Prüfen und Ändern von Datenträgern werden automatisch registriert, wenn sowohl das Authentifizierungs- als auch das Autorisierungs-Plugin aktiviert sind (Details zu Berechtigungen und Verwaltung siehe [Dateispeicher](../../../manual/foundation/file-storage.md) im Benutzerhandbuch). Um diese Endpoints zu deaktivieren, verwenden Sie `createFileServerPlugin({ storageManagementRoutes: false })` in `server/plugins.ts`. Um Seite oder Endpoints anzupassen, führen Sie `pnpm nocobase plugin eject file` aus.
- **Eigener Speicher**: Für einen einzelnen Datenträger, dessen Einstellungen im Code bleiben, übergeben Sie unter `disks` in `server/config/drive.ts` eine synchrone Factory-Funktion ohne Parameter, die ein `DriverContract` zurückgibt; die Einstellungsseite zeigt ihn schreibgeschützt an. Damit Administratoren diese Speicherart direkt auf der Seite hinzufügen können, definieren Sie einen Treiber in einem Plugin: Deklarieren Sie seine Konfiguration mit `defineDriveDriverVariant()`, nehmen Sie das Ergebnis in `configVariants` des Server-Plugins auf und registrieren Sie den Treiber in `boot()` über `driveDriversToken` – beides aus `@nocobase/app-server/drive`. Die Seite erzeugt das Formular aus den `fields` des Treibers. Für ein eigenes Symbol oder Formular registrieren Sie ihn zusätzlich über `clientDriveDriversToken` aus `@nocobase/app-plugin-file/client`.

## Weiterführende Dokumentation

- Admin-Handbuch für Laufwerksverwaltung, Nutzungsübersicht und Verbindungstests: [Handbuch › Dateispeicher](../../../manual/foundation/file-storage.md)
- Upload- und private Download-Routen mit Authentifizierung und Autorisierung absichern: [Routen](routes.md), [Autorisierung](authorization.md)
- Dateitabellen-Migrationen schreiben und Bereinigung bei Transaktions-Rollbacks: [Datenbankmigrationen](../database/migrations.md), [Transaktionen](../database/transactions.md)
- `drive.disks.*`, Geheimnisschutz und gemeinsame Speichervorgaben im Cluster: [Konfiguration](configuration.md), [Deployment](../deployment.md)
