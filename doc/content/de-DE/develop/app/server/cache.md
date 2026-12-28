---
title: "Cache"
metaDescription: "Nutzen Sie @nocobase/caching und cachingToken auf dem NocoBase-3-Server – vom integrierten Memory-Cache über Cache wrap und take, Fixed-Window-Counter und BloomFilter-Prüfungen bis zur config.yml-Feinabstimmung und dem gemeinsamen Enterprise-Redis-Cache."
---

Wenn der Server aufwendige Query-Ergebnisse zwischenspeichern, einmalige Status-Tokens austauschen, Fixed-Window-Rate-Limits verfolgen oder mit minimalem Speicherverbrauch prüfen muss, ob große Mengen von Einträgen bereits gesehen wurden, verwenden Sie den integrierten Caching-Service von NocoBase 3 (`@nocobase/caching` und `@nocobase/app-server/caching`).

Die Standardvorlage registriert bereits `CachingProvider` in `server/app.ts` (stellt das Singleton `cachingToken` bereit) und konfiguriert in `server/config/caching.ts` einen sofort einsatzbereiten Einzelprozess-`memory`-Provider vor. **Während der Entwicklung ist keine Konfiguration nötig: Lösen Sie `cachingToken` auf und verwenden Sie es sofort.** Für Multi-Instanz-Deployments stellen Sie die Konfiguration auf einen gemeinsamen Provider um, ohne Geschäftslogik zu ändern.

> [!TIP]
> Um kritische Abschnitte instanzübergreifend zu serialisieren (statt nur Ergebnisse zu cachen), siehe [Parallelitätssperren](concurrency.md). Um Cache-Einträge nach dem Commit von Schreibvorgängen auf Geschäftstabellen zu invalidieren, siehe [Datenänderungsereignisse](../database/events.md) oder [Transaktionen](../database/transactions.md). Zur Fehlerbehebung bei gemeinsamem Authentifizierungszustand über mehrere Instanzen hinweg siehe [Authentifizierung](authentication.md) und [Deployment](../deployment.md).

## Das passende Caching-Primitiv wählen

`@nocobase/caching` bietet drei nach Namespace isolierte Primitive. Wählen Sie die Schnittstelle, die zu Ihrer fachlichen Semantik passt:

| Primitiv | Zugriff | Typische Einsatzfälle | TTL-Verhalten |
| --- | --- | --- | --- |
| `Cache` | `caching.getCache(...)` | Caching von Query-Ergebnissen, Hot-Konfiguration, Einmal-Token-Austausch (`take`) | Erbt Namespace- und Provider-`defaultTtl`; pro Schreibvorgang überschreibbar |
| `Counter` | `caching.getCounter(...)` | Fixed-Window-Rate-Limiting, Zählen von Wiederholungsversuchen, kurzfristige Kontingentverfolgung | **Erbt `defaultTtl` nicht**; unterstützt nur eine Fixed-Window-TTL beim erstmaligen Erstellen des Schlüssels |
| `BloomFilter` | `caching.getBloomFilter(...)` | Vorab-Deduplizierung großer Datenmengen (eingelöste Gutscheine, verarbeitete IDs, Vorfilterung von Sperrlisten) | **Keine automatische TTL**; rufen Sie am Ende des fachlichen Lebenszyklus explizit `delete(key)` auf |

## Schnellstart: Queries cachen und Einmalverbrauch

Die meisten Anwendungsfälle arbeiten direkt mit `Cache`, der `get`, `getMany`, `has`, `set`, `setMany`, `delete`, `deleteMany`, `take` und `wrap` bereitstellt.

### Variante 1: Automatisches Laden und aktive Invalidierung (`wrap` + `delete`)

Lösen Sie `cachingToken` auf und fordern Sie pro Modul einen Cache mit eigenem Namespace an. Bevorzugen Sie `wrap()` für Lesezugriffe: Bei einem Cache-Miss führt es den Loader aus, schreibt das Ergebnis in den Cache und bündelt gleichzeitig laufende Ladevorgänge für denselben Schlüssel innerhalb des aktuellen Prozesses (Request Coalescing). Rufen Sie `delete()` auf, um den Eintrag nach Änderungen an den zugrunde liegenden Daten aktiv zu invalidieren:

```ts
// Innerhalb eines Geschäftsservices oder Route-Handlers
import { cachingToken } from '@nocobase/app-server/caching';

const caching = app.container.resolve(cachingToken);
const pricingCache = caching.getCache({
  namespace: 'orders:pricing',
  defaultTtl: '1m',
});

// Lädt bei einem Miss mit der Standard-TTL des Namespace (1 Minute); ein 3. Argument überschreibt die TTL je Aufruf in ms
const tier = await pricingCache.wrap(`customer:${customerId}`, () =>
  loadCustomerTier(customerId),
);

// Cache nach dem Aktualisieren der Kundenstufe aktiv invalidieren
await pricingCache.delete(`customer:${customerId}`);
```

### Variante 2: Atomarer Einmalverbrauch (`take`)

Für OAuth-Callback-States, einmalige Autorisierungscodes oder kurzlebige Credential-Austausche verwenden Sie `take()`, um den Eintrag atomar zu lesen und zu löschen, sodass dasselbe Token nur genau einmal eingelöst werden kann:

```ts
const tokenCache = caching.getCache({
  namespace: 'orders:tokens',
  defaultTtl: '5m',
});

await tokenCache.set(tokenKey, { orderId });
// Liest und entfernt den Eintrag atomar; liefert undefined, falls fehlend oder bereits verbraucht
const payload = await tokenCache.take<{ orderId: string }>(tokenKey);
```

- **Namespaces nach Modul trennen**: Verwenden Sie `<modul>:<zweck>` (wie `orders:pricing`); leere Zeichenketten werden abgewiesen. Zentralisieren Sie `getCache()`-Aufrufe für denselben Namespace in einem einzelnen Service oder einer Factory (siehe [Services und Container](services-and-container.md)), damit unterschiedliche Aufrufstellen keine widersprüchlichen `defaultTtl`-Werte übergeben.
- **Wann Primitive angefordert werden sollten**: `cachingToken` wird früh beim Start registriert, während externe Treiber wie Enterprise Redis erst während des Plugin-`register()` eingebunden werden. Fordern Sie `Cache`-, `Counter`- oder `BloomFilter`-Handles in `boot()`, Container-Singleton-Factories oder Request-Handlern an, statt bereits in `register()` vor Abschluss der Treiberregistrierung Abrufe auszulösen.

## Fortgeschrittene Nutzung und Fallstricke

### Fixed-Window-Zählung (`Counter`)

`Counter` bietet `get(key)` (liefert `0`, falls der Schlüssel nicht existiert), `increment(key, amount = 1, ttl?)` sowie `reset(key)` und eignet sich ideal für Rate Limiting und kurzfristige Kontingentverfolgung:

```ts
const exportCounter = caching.getCounter({
  namespace: 'orders:export-limit',
});

// Setzt ein 60-Sekunden-Fenster beim erstmaligen Erstellen des Schlüssels; weitere Inkremente verlängern den Ablauf nicht
const count = await exportCounter.increment(`user:${userId}`, 1, 60_000);
if (count > 10) {
  throw new Error('Zu viele Exportanfragen in dieser Minute');
}
```

- **Fixed-Window-TTL beim ersten Schreibvorgang**: Eine an `increment()` übergebene `ttl` greift ausschließlich beim erstmaligen Erstellen des Schlüssels; nachfolgende Inkremente erneuern sie nicht. `Counter` erbt die `defaultTtl` des Providers nicht; das Weglassen von `ttl` erzeugt einen Schlüssel, der niemals abläuft.
- **Nicht für Finanzbücher geeignet**: `amount` akzeptiert beliebige endliche positive, negative oder Gleitkommazahlen, doch `Counter` bietet weder Datenbanktransaktionen noch buchhalterische Präzision. Verwenden Sie ihn niemals für finanzielle Abrechnungen.

### Vorab-Deduplizierung für große Datenmengen (`BloomFilter`)

`BloomFilter` prüft mit minimalem Speicherbedarf, ob ein Element möglicherweise bereits gesehen wurde (erlaubt eine kleine Falsch-Positiv-Rate bei null Falsch-Negativen):

```ts
const couponBloom = caching.getBloomFilter({
  namespace: 'orders:coupons',
});

// Kapazität und Fehlerrate beim Kampagnen-Setup vorreservieren (idempotent bei identischen Optionen; nicht bei jedem Request nötig)
await couponBloom.reserve(campaignId, {
  capacity: 100_000,
  errorRate: 0.001,
});

// false garantiert, dass das Element noch nicht gesehen wurde; true bedeutet möglicherweise gesehen und erfordert noch eine Datenbankprüfung
const maybeUsed = await couponBloom.has(campaignId, couponCode);
if (!maybeUsed) {
  await couponBloom.add(campaignId, couponCode);
}
```

- **Vor der Nutzung reservieren, nach Abschluss löschen**: Lesen oder Schreiben vor `reserve()` sowie ein erneuter Aufruf von `reserve()` mit abweichenden Optionen werfen einen Fehler. `BloomFilter` läuft niemals automatisch ab; rufen Sie nach Ende der Kampagne explizit `delete(campaignId)` auf, um Speicher freizugeben.
- **Sofort bereit für Multi-Instanz-Deployments**: Der Enterprise-Redis-Treiber läuft auf Standard-Redis >= 6.2 ganz ohne RedisBloom-Modul. Ein Überschreiten von `capacity` oder Redis-Schlüsselverdrängung (Eviction) erhöht jedoch die Falsch-Positiv-Rate und hebt die Garantie von null Falsch-Negativen auf.

### Vier wichtige Grenzen in der Entwicklung

1. **`wrap()` bündelt parallele Ladevorgänge nur innerhalb eines Prozesses**: Gleichzeitige Requests für denselben fehlenden Schlüssel auf derselben `Cache`-Instanz führen `loader` nur einmal aus, doch getrennte Instanzen in einem Multi-Instanz-Cluster können `loader` jeweils einmal ausführen. Kombinieren Sie `wrap()` mit [Parallelitätssperren](concurrency.md), wenn strikte instanzübergreifende Serialisierung erforderlich ist.
2. **`undefined` wird nicht gecacht, `null` und andere falsy Werte hingegen schon**: Gibt der `loader` von `wrap()` `undefined` zurück, wird nichts in den Speicher geschrieben (ein direkter Aufruf von `cache.set(key, undefined)` wirft unter Enterprise Redis einen Fehler). `null`, `false`, `0` und `''` werden normal gecacht. Geben Sie zum Schutz vor Cache Penetration explizit `null` zurück und cachen Sie es.
3. **TTL-Priorität und Einheitenregeln**: Die wirksame Reihenfolge lautet „`ttl` pro Operation > Namespace-`defaultTtl` > Provider-Konfiguration `defaultTtl` > kein Ablauf“ (konfiguriert der `memory`-Treiber `maxTtl`, wird die effektive TTL zusätzlich bei `maxTtl` gedeckelt). Konfigurationsfelder und `getCache({ defaultTtl })` akzeptieren positive Millisekundenzahlen oder kleingeschriebene Dauer-Strings (wie `'500ms'`, `'30s'`, `'5m'`, `'1h'`, `'1d'`). Laufzeit-`ttl`-Argumente von Methoden müssen positive endliche Millisekundenzahlen sein (`0`, negative Werte, `NaN` und `Infinity` werfen alle Fehler).
4. **Zwischen mehreren Providern explizit wählen, ohne stillen Fallback**: Übergeben Sie `provider` an `getCache`, `getCounter` oder `getBloomFilter`, um einen vom Standard abweichenden Provider auszuwählen (z. B. lokale heiße Einträge in `provider: 'memory'` halten, während das Standard-`redis` für clusterweit geteilten Zustand dient). Nicht konfigurierte Provider-Namen oder nicht registrierte Treiber werfen sofort Fehler, statt still auf Memory zurückzufallen.

## Produktionskonfiguration und gemeinsamer Enterprise-Redis-Cache

### Lokalen Memory-Provider abstimmen (`config.yml`)

Die Datei `server/config/caching.ts` der Standardvorlage konfiguriert den `memory`-Provider vor (Standardwerte: `default: 'memory'`, `defaultTtl: '5m'`, `maxSize: 2_000`, `useClone: true`) und definiert keine integrierten `CACHING_*`-Umgebungsvariablen-Mappings. Überschreiben Sie die Einstellungen bei Bedarf in `config.yml` im Deployment-Stammverzeichnis:

```yaml
# config.yml (im Anwendungsstammverzeichnis)
caching:
  default: memory
  providers:
    memory:
      driver: memory
      defaultTtl: 10m
      maxTtl: 1h
      maxSize: 5000
      checkInterval: 1m
      useClone: true
```

| Option | Vorlagen-Standard | Beschreibung |
| --- | --- | --- |
| `defaultTtl` | `'5m'` | Provider-weite Standard-TTL für `Cache` (positive Millisekunden oder Dauer-String) |
| `maxTtl` | Keine | Maximal zulässige TTL-Obergrenze für `Cache` (positive Millisekunden oder Dauer-String) |
| `maxSize` | `2000` | Unabhängiges LRU-Eintragslimit pro `Cache`- oder `Counter`-Namespace (positive Ganzzahl) |
| `checkInterval` | Keine | Hintergrund-Bereinigungsintervall zum Entfernen abgelaufener `Cache`-Einträge (positive Millisekunden oder Dauer-String) |
| `useClone` | `true` | Erstellt beim Lesen und Schreiben tiefe Kopien von `Cache`-Werten, damit Mutationen beim Aufrufer gecachte Daten nicht beschädigen |

### Multi-Instanz-Deployments: Wechsel zum Enterprise-Redis-Provider

> [!NOTE]
> Der Redis-Cache-Provider wird vom Enterprise-Plugin `@nocobase/app-plugin-caching-redis` bereitgestellt und setzt einen regulären Standalone-Redis-Server >= 6.2 voraus. Community- und Professional-Vorlagen enthalten dieses Plugin nicht. Die Enterprise-Vorlage installiert es vorab, ohne es zu aktivieren; vor der Nutzung müssen Sie `@nocobase/app-plugin-caching-redis/server` explizit in `server/plugins.ts` auf jeder Instanz registrieren.

Schritt 1: Registrieren Sie das Plugin in `server/plugins.ts`, idealerweise an erster Stelle (mindestens vor der Authentifizierung und jedem anderen Plugin, das auf gemeinsames Caching angewiesen ist; die Standardvorlage registriert den Kern-`CachingProvider` in `server/app.ts` bereits vor den Plugins, sodass Verbindungen in `boot()` zuerst geöffnet und während `shutdown()` in umgekehrter Reihenfolge erst nach dem Leeren getrennt werden):

```ts
// server/plugins.ts
import cachingRedis from '@nocobase/app-plugin-caching-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';
// ... weitere Plugin-Imports

const serverPlugins: AppServerPlugins = defineServerPlugins([
  cachingRedis,
  // ... weitere Plugins
]);

export default serverPlugins;
```

Schritt 2: Konfigurieren Sie `driver: redis` in `config.yml` im Deployment-Stammverzeichnis und setzen Sie `default` auf diesen Provider:

```yaml
# config.yml
caching:
  default: redis
  providers:
    memory:
      driver: memory
      defaultTtl: 5m
    redis:
      driver: redis
      keyPrefix: orders-prod
      defaultTtl: 5m
      connectTimeoutMs: 2000
      commandTimeoutMs: 5000
      shutdownTimeoutMs: 30000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
```

> [!WARNING]
> Verwenden Sie in `config.yml` keine `${VAR}`-Platzhalter: YAML-Konfiguration expandiert Umgebungsvariablen nicht automatisch, und das Caching-Plugin besitzt kein integriertes implizites `REDIS_PASSWORD`-Mapping (siehe [Konfiguration](configuration.md)). Um das Passwort über eine Umgebungsvariable einzuspeisen, ergänzen Sie ein explizites `env`-Mapping mit `secret: true` in der Datei `server/config/caching.ts` Ihrer Anwendung.

```ts
// server/config/caching.ts (ein env-Mapping zusätzlich zur Konfiguration der Standardvorlage ergänzen)
import { defineAppConfig, envString } from '@nocobase/app-server/config';
import type { CachingConfig } from '@nocobase/caching';

export default defineAppConfig<CachingConfig>({
  env: {
    REDIS_PASSWORD: envString('providers.redis.connection.password', {
      secret: true,
    }),
  },
  // ... ursprüngliche fields, secret und defaults der Vorlage beibehalten
});
```

Das Pfadsegment `redis` muss mit dem Provider-Namen in `config.yml` übereinstimmen, und `REDIS_PASSWORD` sollte nur in Umgebungen gesetzt sein, in denen dieser Provider deklariert ist (andernfalls erzeugt das Zusammenführen der Konfiguration einen ungültigen Eintrag ohne `driver` und blockiert den Start). Ist Redis-ACL aktiviert, setzen Sie zusätzlich `username` unter `connection`.

Fünf zentrale Einschränkungen beim produktiven Einsatz von Redis-Caching:

1. **Strikte Allowlist und Verbindungsgrenzen**: Erfordert `driver: 'redis'`, ein nicht-leeres `keyPrefix` sowie `connection.host`. `connection` akzeptiert ausschließlich `host`, `port` (Standard `6379`), `db` (Standard `0`), `username` und `password`; `connection.url`, TLS, Redis Cluster, Sentinel und `memory`-spezifische Felder werden nicht unterstützt. Während `boot()` validiert und verbindet das Plugin aktiv **alle** `driver: 'redis'`-Provider in `caching.providers` (selbst wenn `default` noch auf `memory` steht).
2. **Strikte Validierung reiner JSON-Werte**: In `Cache` geschriebene Werte dürfen ausschließlich `null`, Booleans, Strings, endliche Zahlen (ohne `-0`), dichte Arrays und einfache Objekte sein. `Date`, `Buffer`, `Map` / `Set`, benutzerdefinierte Klasseninstanzen, `undefined`-Eigenschaftswerte, Funktions-Eigenschaften, Accessors und zyklische Referenzen werfen alle sofort Fehler. Wandeln Sie Datums- und Domänenobjekte vor dem Caching in reines JSON um (z. B. Datumsangaben als ISO-Strings).
3. **Harte Größen- und Batch-Obergrenzen**: Die Standard-`limits` sind harte Obergrenzen: `1 MiB` pro Wert, `4 KiB` pro physischem Schlüssel, `1000` Einträge und `8 MiB` pro Batch-Operation sowie `8 MiB` Bitmap mit `32` Hashfunktionen für BloomFilter. Konfigurierte `limits` lassen sich nur senken, niemals anheben. `setMany` ist nicht transaktional; ein Fehler mitten im Batch macht bereits geschriebene Einträge nicht rückgängig.
4. **Fail-Fast ohne automatische Wiederverbindung**: Offline-Queueing, Befehls-Wiederholungen und automatisches Reconnect sind deaktiviert. Fehler werfen bereinigte Ausnahmen ohne Preisgabe von Zugangsdaten oder Schlüsselwerten, und eine vollständig abgebrochene TCP-Verbindung erfordert einen Neustart der Anwendungsinstanz zur Wiederherstellung. Wiederholen Sie niemals blind ein `take()` oder `increment()` mit unbekanntem Ausgang.
5. **Umgebungsisolation und Betriebsdiagnose**: Verwenden Sie pro Umgebung ein eigenes `keyPrefix` (identisch auf allen Instanzen derselben Umgebung, wobei Präfixe keine Zugriffskontrollgrenze darstellen). Konfigurieren Sie `maxmemory-policy noeviction` auf Redis-Servern, die Authentifizierungszustände oder Rate-Limit-Counter halten, und führen Sie niemals `FLUSHDB` / `FLUSHALL` aus. Rufen Sie `caching.describe()` auf, um sicher eine zugangsdatenfreie Zusammenfassung des Sharing-Modus zu lesen (Module wie [Authentifizierung](authentication.md) prüfen damit `sharing === 'shared'`).

### Eigene Treiber und Isolation in Unit-Tests

- **Erweiterung um eigene Cache-Treiber**: Rufen Sie in einem eigenen `ServiceProvider.register()` `app.container.resolve(cachingToken).registerDriver({ name, sharing, createProvider })` auf, um einen instanzbezogenen Treiber zu registrieren. `createProvider` muss synchron sein, und Sie sollten explizit `sharing: 'local' | 'shared'` deklarieren (andernfalls meldet `caching.describe()` `'unknown'`).
- **Isolation in Unit-Tests**: Rufen Sie in Vitest-Unit-Tests `createCaching()` aus `@nocobase/caching` auf, um eine isolierte In-Memory-Instanz für den getesteten Service anzulegen, und räumen Sie sie in `afterEach` auf:

```ts
import { afterEach, expect, it } from 'vitest';
import { createCaching, type Caching } from '@nocobase/caching';

let caching: Caching | undefined;

afterEach(async () => {
  await caching?.dispose();
  caching = undefined;
});

it('nutzt einen isolierten In-Memory-Cache', async () => {
  caching = createCaching();
  const cache = caching.getCache({ namespace: 'orders:test' });
  await cache.set('customer:1', { tier: 'gold' });
  expect(await cache.get('customer:1')).toEqual({ tier: 'gold' });
});
```

## Weiterführende Dokumentation

- [Parallelitätssperren](concurrency.md): Instanzübergreifender gegenseitiger Ausschluss für kritische Abschnitte und synchrone Executoren
- [Konfiguration](configuration.md): Deklarationen unter `server/config/`, explizite Umgebungsvariablen-Mappings und Secret-Schwärzung
- [Authentifizierung](authentication.md): Instanzübergreifender Austausch von Authentifizierungszuständen und Abstimmung über `caching.describe()`
- [Datenänderungsereignisse](../database/events.md): Präzise Cache-Invalidierung nach dem Commit von Datenbanktransaktionen
- [Deployment](../deployment.md): Einzelknoten-Produktionssetups und zustandslose Enterprise-Multi-Instanz-Cluster
- [Übersicht Cluster-Deployment](../../../manual/operations/cluster/overview.md): Enterprise-Cluster-Readiness-Prüfungen und gemeinsame Infrastruktur
- [Service-Tokens](../../reference/service-tokens.md): Schnellreferenz der Importpfade für Kern- und Plugin-`ServiceToken`
- [Testen](../testing.md): Anwendungstestschichten, isolierte Vitest-Umgebungen und Integrationsverifizierung
