---
title: Transaktionen
metaDescription: "Transaktionsgrenzen in NocoBase 3 definieren, verschachtelte Savepoints sowie afterCommit-/afterRollback-Callbacks nutzen, 409-Konflikte bei Unique-Constraints und Optimistic Locking behandeln und Zuständigkeiten zwischen Transaktionen, Idempotenz-Belegen, Concurrency-Sperren und Migrationssperren abgrenzen."
---

Transaktionen stellen sicher, dass eine Gruppe von Operationen auf derselben Datenbankverbindung gemeinsam committet oder zurückgerollt wird. Bei gleichzeitigen Änderungen oder wiederholten Anfragen nach Client-Timeouts reichen Transaktionen allein nicht aus: Kombinieren Sie sie mit Unique-Constraints der Datenbank, Versionsprüfungen über Optimistic Locking und Idempotenz-Belegen, um die Datenkonsistenz zu wahren.

## Die Transaktionsverbindung verwenden

Fassen Sie Lese- und Schreibvorgänge, die gemeinsam erfolgreich sein oder gemeinsam scheitern müssen, in einer Transaktion zusammen, und stellen Sie sicher, dass jede Operation innerhalb des Callbacks die übergebene Transaktionsverbindung `tx` nutzt:

```ts
await db.transaction(async (tx) => {
  const orders = tx.repository('orders').withPolicy(orderPolicy);
  const customers = tx.repository('customers').withPolicy(customerPolicy);

  const order = await orders.findOne({ filter: { id: orderId } });
  if (!order) throw new Error('Bestellung nicht verfügbar.');
  const customer = await customers.findOne({ filter: { id: customerId } });
  if (!customer) throw new Error('Kunde nicht verfügbar.');

  await orders.updateOne({
    filter: { id: orderId },
    values: { customerId, updatedAt: new Date() },
  });
});
```

- **Äußere Verbindungen niemals mischen**: Aufrufe auf dem äußeren `db.repository()` oder `db.query()` innerhalb einer Transaktion laufen außerhalb dieser Transaktion; wird ein Fehler abgefangen und normal zurückgekehrt, kann es zu Teil-Commits kommen.
- **`tx` weiterreichen**: Wenn Sie einen Service auf zusammenarbeitende Hilfsmethoden aufteilen, reichen Sie `tx` als Parameter durch. Speichern Sie `tx` niemals in einem Singleton-Feld und übergeben Sie es nicht an einen Hintergrundjob zur Wiederverwendung nach Ende der Transaktion.
- **Verschachtelte Transaktionen legen automatisch Savepoints an**: Der Aufruf von `tx.transaction(...)` innerhalb einer Transaktion erzeugt automatisch einen Savepoint; ein Fehler im inneren Callback rollt nur diesen Savepoint zurück, sodass die äußere Transaktion den Fehler abfangen und die übrigen Änderungen dennoch committen kann.
- **Benannte Verbindungen und Grenzen zwischen Verbindungen**: Nutzen Sie `db.connection('analytics').transaction(...)` für benannte Verbindungen. Mehrere Datenbankverbindungen bilden **keine** verteilte Transaktion; siehe [Externe Datenbanken anbinden](external-databases.md).
- **Cache bei Schemaänderungen isolieren**: Übergeben Sie `{ collectionCache: 'isolated' }` nur dann, wenn eine Transaktion Tabellenschemas oder Metadaten verändert, damit nicht committete Metadaten den gemeinsamen Cache nicht verunreinigen.

## Commit- und Rollback-Callbacks

Wenn Sie nach dem Commit einer Transaktion Caches invalidieren oder nachgelagerte Systeme benachrichtigen bzw. bei einem Rollback temporäre Ressourcen bereinigen möchten, registrieren Sie `afterCommit()` und `afterRollback()` auf der Transaktionsverbindung:

```ts
await db.transaction(async (tx) => {
  await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'paid' },
  });

  tx.afterCommit(async () => {
    // Die äußerste Transaktion wurde committet und tx ist geschlossen; tx hier niemals wiederverwenden
    await invalidateOrderCache(orderId);
  });
});
```

- **`tx.afterCommit(callback)`**: Läuft erst, nachdem die äußerste Transaktion committet wurde. Callbacks, die in einem verschachtelten Savepoint registriert wurden, werden zusammen mit der äußeren Transaktion ausgeführt und verworfen, falls dieser Savepoint zurückgerollt wird. Das äußere `transaction()` wartet auf den Abschluss aller `afterCommit`-Callbacks, bevor es auflöst. Ein Fehler innerhalb eines Callbacks macht committete Daten nicht rückgängig; müssen Sie im Callback erneut in die Datenbank schreiben, öffnen Sie eine neue Transaktion über das äußere `db`.
- **`tx.afterRollback(callback)`**: Erhält das Fehlerobjekt und läuft, wenn die zugehörige Transaktion oder der zugehörige Savepoint zurückgerollt wird (einschließlich Commit-Fehlern); außerhalb einer Transaktion aufgerufen wird der Callback ignoriert.

> **Commit-Callbacks sind keine zuverlässige Zustellung**
>
> E-Mails, externe HTTP-Aufrufe und asynchrone Nachrichten werden mit der Datenbank nicht zurückgerollt, und ein Prozessabsturz kann die Ausführung von `afterCommit` verhindern. Wenn eine Zustellung nach dem Daten-Commit garantiert erfolgen muss, schreiben Sie den ausstehenden Versanddatensatz zusammen mit der fachlichen Änderung in derselben Transaktion (Outbox-Muster) und lassen Sie wiederanlauffähige [Hintergrundjobs](../server/jobs.md) oder [State Machines](../server/state-machine.md) die Zustellung asynchron übernehmen.

## Transaktionen und Konsistenz bei Nebenläufigkeit

### Transaktionen ersetzen keine fachlichen Constraints

| Anforderung | Zusätzlich zu Transaktionen benötigter Mechanismus |
| --- | --- |
| Eindeutige fachliche Schlüssel | Datenbank-Unique-Constraint + Übersetzung in `409`-Konflikt |
| Referenzen müssen auf gültige Datensätze zeigen | Fremdschlüssel-Constraints und Löschregeln passend zu den Fachregeln |
| Verlorene Updates durch spätere Schreibvorgänge verhindern | Optimistic Locking mit `ifVersion` (`VERSION_CONFLICT`) oder Concurrency-Sperren |
| Doppelte Schreibvorgänge bei Timeout-Wiederholungen verhindern | `Idempotency-Key`-Beleg auf derselben Verbindung |
| Änderungen nur auf autorisierten Datensätzen zulassen | `withPolicy()` auf Repositories innerhalb der Transaktion binden |

### Unique-Constraint- und Optimistic-Lock-Konflikte behandeln

Das vorherige Prüfen auf Duplikate vor dem Einfügen lässt bei Nebenläufigkeit weiterhin ein Zeitfenster für Race Conditions. Verlassen Sie sich auf Unique-Constraints der Datenbank als Absicherung und wandeln Sie Verletzungen mithilfe von `isUniqueConstraintViolation()` aus `@nocobase/db` in HTTP `409` um:

```ts
import { isUniqueConstraintViolation } from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

try {
  await tx.repository('orders').withPolicy(policy).createOne({
    values: { orderNo, amount },
  });
} catch (error) {
  if (isUniqueConstraintViolation(error)) {
    throw new ApiError({
      status: 'ALREADY_EXISTS',
      reason: 'ORDER_NO_TAKEN',
      domain: 'orders',
      message: 'Eine Bestellung mit dieser Nummer existiert bereits.',
    });
  }
  throw error;
}
```

`isUniqueConstraintViolation()` erkennt Verletzungen von Unique-Constraints automatisch über alle offiziell unterstützten Datenbanken hinweg (und prüft verschachtelte `cause`-Ketten), sodass Sie keine datenbankspezifischen Fehlercodes manuell auswerten müssen.

Bei Update-Kollisionen durch Optimistic Locking wirft Repository `VERSION_CONFLICT`, was auf HTTP `409` (`ABORTED`) abgebildet wird; lassen Sie diesen Fehler in Ihrem Route-Handler einfach weiterlaufen (siehe [Routen](../server/routes.md)).

### Doppelte Übermittlungen mit Idempotenz-Belegen verhindern

Gegen Wiederholungen nach Netzwerk-Timeouts oder versehentliche Doppelklicks im Frontend kann eine Transaktion allein nicht verhindern, dass dieselbe fachliche Anfrage zweimal ausgeführt wird. Standardmäßige Repository-Schreibrouten aktivieren den `Idempotency-Key`-Schutz standardmäßig. Verwenden Sie für eigene Schreibrouten `executeIdempotentMutation()` aus `@nocobase/app-server/router`, sodass **der Belegdatensatz und die fachliche Schreiboperation atomar in derselben Transaktion `tx` committet oder zurückgerollt werden** (Fehler hinterlassen keinen verwaisten Beleg, und parallele Wiederholungen lesen automatisch das erfolgreiche Ergebnis). Vollständige Integrationsdetails, Schlüsselformat und Anbindung an Client-Formulare finden Sie unter [Routen](../server/routes.md).

### Aufgabentrennung zu Concurrency- und Migrationssperren

| Mechanismus | Was er schützt | Grenze und Einstiegspunkt |
| --- | --- | --- |
| **Datenbanktransaktion** | Atomares Commit und Rollback mehrerer SQL-Anweisungen auf einer Verbindung | `db.transaction()`, nur für eine einzelne Verbindung |
| **Unique-Constraint / Optimistic Locking** | Verhindert doppelte fachliche Schlüssel und verlorene parallele Updates | Tabellen-Constraints + `ifVersion` |
| **Idempotenz-Beleg** | Verhindert die doppelte Ausführung durch Netzwerk-Wiederholungen und Doppelübermittlungen | `executeIdempotentMutation()` + `Idempotency-Key` |
| **Concurrency-Sperre** | Serialisiert kritische Abschnitte wie externe Synchronisierungen oder Nummernvergaben | `@nocobase/app-plugin-concurrency`, für Multi-Instanz-Deployments auf ein Redis-Backend umschaltbar; siehe [Concurrency-Sperren](../server/concurrency.md) |
| **Migrations- / Seed-Sperre** | Verhindert, dass mehrere Prozesse Schemamigrationen oder Initialisierungen gleichzeitig ausführen | `__nocobase_migration_lock` / `__nocobase_seed_lock`, mit automatischer Übernahme nach Ablaufzeit; siehe [Datenbankmigrationen](migrations.md) |

## Weiterführende Dokumentation

- Repository-Zugriffe mit Berechtigungsrichtlinien und optimistischem Locking (`ifVersion`): [Lesen und Schreiben mit Repository](repositories.md)
- Datenänderungsereignisse innerhalb der Transaktion und nach dem Commit: [Datenänderungsereignisse](events.md)
- Verteilte Locks für kritische Abschnitte außerhalb einer einzelnen Transaktion: [Concurrency-Locks](../server/concurrency.md)
- Idempotente Schreib-Endpunkte (`executeIdempotentMutation`) und Konfliktantworten: [Routen](../server/routes.md)
