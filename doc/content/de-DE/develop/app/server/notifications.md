---
title: Benachrichtigungen
metaDescription: "Entwickeln Sie serverseitige Benachrichtigungsfunktionen in NocoBase 3: notify(), send() und sendTransient() aufrufen und den Zustellstatus verfolgen, Benachrichtigungsvorlagen (mit online bearbeitbaren Texten und kanalbezogenen Varianten) erweitern sowie Benachrichtigungskanäle über ChannelInstance, defineConfigVariant und smsProviderRegistryToken ergänzen."
---

Die Standardvorlage von NocoBase 3 bringt den Benachrichtigungskern sowie integrierte Kanäle mit, darunter In-App-Posteingang, E-Mail, SMS, Gruppen-Bots und Browser-Push. Die serverseitige Entwicklung gliedert sich in drei Bereiche: **Benachrichtigungen senden und Status verfolgen**, **Benachrichtigungsvorlagen erweitern** und **Benachrichtigungskanäle erweitern**.

> [!TIP]
> Um integrierte Kanäle zu konfigurieren, Zustellprotokolle einzusehen oder persönliche Einstellungen in der Admin-Oberfläche zu verwalten, siehe [Benachrichtigungen](../../../manual/foundation/notifications.md). Für Mitglieder, die persönliche oder Team-Postfächer zum Senden und Empfangen von E-Mail-Verläufen verbinden, siehe [E-Mail](../../../manual/foundation/mail.md). Für SMS-Bestätigungscodes und Rufnummernverknüpfungen bevorzugen Sie das Verifizierungs-Plugin, sofern `@nocobase/app-plugin-verification` installiert ist.

## Benachrichtigungen senden und Status verfolgen

Lösen Sie `notificationServiceToken` (`@nocobase/app-plugin-notification/server`) aus dem Container auf und wählen Sie die passende Methode je nach Empfängertyp und Sensibilität:

| Methode | Empfänger | Zustellmechanismus und Anwendungsfall |
| --- | --- | --- |
| `notify(kind, input)` | Interne Benutzer-IDs | **Empfohlen**. Steuert den Versand anhand der Richtlinie der Benachrichtigungsvorlage und der Benutzereinstellungen, wiederholt asynchron über [Hintergrundjobs](jobs.md) und schreibt Zustellprotokolle |
| `send(input)` | Native Adressen oder Gruppen-Webhooks | Spricht benannte Kanäle direkt an; geeignet für externe E-Mail-Adressen, Rufnummern oder feste Gruppen-Bots |
| `sendTransient(input)` | Native Adressen | **Wird nicht persistiert, nicht in eine Queue eingereiht und nicht automatisch wiederholt**. Ausschließlich für einmalige sensible Zugangsdaten oder temporäre Anmeldelinks verwenden |

```ts
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';

const notifications = app.container.resolve(notificationServiceToken);

// 1. Für Systembenutzer: Benachrichtigungsvorlage verwenden (empfohlen)
await notifications.notify('orders.approved', {
  to: [order.ownerId],
  data: { orderNo: order.orderNo },
  target: { type: 'route', path: `/orders/${order.id}` },
  source: {
    type: 'orders',
    referenceId: order.id,
    label: order.orderNo,
    path: `/orders/${order.id}`,
  },
  idempotencyKey: `orders.approved:${order.id}:${order.version}`,
});

// 2. Für externe Adressen oder feste Gruppen-Bots: direkt über den Kanalnamen senden
await notifications.send({
  idempotencyKey: `deploy:${releaseId}`,
  messages: {
    'ops-feishu': {
      title: 'Deployment abgeschlossen',
      text: `Release ${releaseTag} ist jetzt aktiv.`,
      target: { type: 'url', url: 'https://apps.example.com/deployments/42' },
    },
  },
});

// 3. Einmalige sensible Zugangsdaten: direkter Versand ausschließlich im Arbeitsspeicher (niemals notify / send verwenden)
const [result] = await notifications.sendTransient({
  channel: 'system-sms',
  message: {
    to: '+8613800138000',
    template: 'code',
    params: { code: oneTimeCode },
  },
});
```

- **Idempotenz und Konfliktschutz**: Doppelte Ereignisse müssen denselben `idempotencyKey` wiederverwenden. Wird derselbe Schlüssel mit geänderten Empfängern, Daten oder Nachrichten-Payloads wiederverwendet, wird `NotificationIdempotencyConflictError` (`IDEMPOTENCY_KEY_CONFLICT`) geworfen.
- **Deep-Links und Quellenzuordnung**: Übergeben Sie in `target` relative In-App-Pfade ohne das Deployment-Mount-Präfix; sobald `app.publicOrigin` konfiguriert ist, erzeugt die Plattform automatisch die vollständige `targetUrl` für E-Mail-Vorlagen. `source.label` dient der Suche und Anzeige in den Zustellprotokollen; schreiben Sie es nicht in den Nachrichtentext.
- **Statusbeobachtung und Wiederholungen**: Erfolgreiches Einreihen bedeutet noch keine erfolgreiche Zustellung. Verfolgen Sie den Zustellstatus mit `getByIdempotencyKey()`, `getNotification()` und `onStatusChanged()`. Nur endgültig fehlgeschlagene Zustellungen (`failed`) lassen sich über `retryDelivery({ deliveryId, reason })` erneut versuchen; bei `unknown`-Ergebnissen infolge von Netzwerk-Timeouts prüfen Sie zunächst das externe Ergebnis, bevor Sie über einen erneuten Versand entscheiden.

## Benachrichtigungsvorlagen erweitern

**Benachrichtigungsvorlagen (im Code und in APIs als `kind` bezeichnet)** werden im Code von dem Modul registriert, dem das Geschäftsereignis gehört. Nach der Registrierung erscheinen sie automatisch unter **System settings › Notifications › Notification templates** sowie unter **Personal settings › Notifications**.

### 1. Einfache Benachrichtigungsvorlage registrieren

Lösen Sie in `ServiceProvider.boot()` das Token `notificationTemplateRegistryToken` (Alias: `notificationKindRegistryToken`) auf, rufen Sie `register()` auf und führen Sie den zurückgegebenen Abmelde-Callback in `shutdown()` aus:

```ts
// server/providers/order-notifications.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { notificationTemplateRegistryToken } from '@nocobase/app-plugin-notification/server';

export class OrderNotificationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'orders.notifications';
  private unregister?: () => void;

  public override boot(): Promise<void> {
    const registry = this.app.container.resolve(
      notificationTemplateRegistryToken,
    );
    this.unregister = registry.register({
      id: 'orders.approved',
      contributor: 'orders',
      category: 'Aufträge',
      categoryKey: 'orders',
      name: 'Auftrag freigegeben',
      trigger: 'Wird gesendet, wenn ein Auftrag freigegeben wird',
      recipients: 'Auftragsverantwortlicher',
      businessRule: 'Wird bei jedem Abschluss einer Freigabe ausgelöst',
      locales: ['en-US', 'zh-CN'],
      languagePolicy: 'Versand in der Sprache des Empfängers, standardmäßig mit Fallback auf Englisch',
      variables: [{ name: 'orderNo', description: 'Auftragsnummer' }],
      channels: { 'in-app': 'required', email: 'on', 'web-push': 'off' },
      content: ({ locale, data, channelType, targetUrl }) => {
        const orderNo = String(data.orderNo);
        const link =
          channelType === 'email' && targetUrl ? `\n${targetUrl}` : '';
        if (locale === 'zh-CN') {
          return {
            title: `订单 ${orderNo} 已审批通过`,
            body: `订单 ${orderNo} 已通过审批，可继续后续处理。${link}`,
          };
        }
        return {
          title: `Order ${orderNo} approved`,
          body: `Order ${orderNo} has been approved and is ready for the next step.${link}`,
        };
      },
      sample: { orderNo: 'ORD-2026-0001' },
    });
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.unregister?.();
    this.unregister = undefined;
    return Promise.resolve();
  }
}
```

- **Anforderungen an `content()` und `sample`**: `content()` muss eine reine Funktion sein (gibt ausschließlich `{ title, body, html? }` zurück, ohne Datenbankabfragen oder externe API-Aufrufe). Zusätzlich müssen Sie synthetische Vorschaudaten über `sample` bereitstellen (oder `render` / `applicationTemplate` angeben); andernfalls wirft `register()` einen Validierungsfehler.
- **`categoryKey`**: Dient zum Filtern von In-App-Nachrichten nach Kategorie. Bei Weglassen wird der Schlüssel aus dem Standardtext von `category` abgeleitet; setzen Sie ihn explizit, falls sich die Anzeigebezeichnung ändern kann.

### 2. Kanal-Routing-Modi und Sprachvarianten steuern

Benachrichtigungsvorlagen unterstützen je nach Geschäftsszenario drei Modi für die Kanaldeklaration:

| Modus | Syntax für `channelSelection` und `channels` | Anwendungsfall |
| --- | --- | --- |
| **Benutzereinstellungen (Standard)** | Weggelassen oder `'recipient'`, `channels: { 'in-app': 'required', email: 'on', 'web-push': 'off' }` | Reguläre Benutzerbenachrichtigungen; `'required'` wird immer gesendet, `'on'` / `'off'` sind pro Benutzer konfigurierbar, und **`in-app` ist stets verpflichtend** |
| **Vom Absender vorgegeben** | `channelSelection: 'sender'`, `channels: ['in-app', 'email']` | Kanäle werden je Versand durch Geschäftsregeln oder Workflow-Knoten bestimmt; `notify()` verlangt `channelTypes`, und die Vorlage erscheint nicht in den persönlichen Einstellungen |
| **Nur Katalog** | `channels: () => [...]` plus `render(locale, 'definition' \| 'sample', channelType?)` | Richtet sich an externe E-Mail-Adressen ohne Benutzerkonto (etwa Benutzereinladungen); der Geschäftscode ruft direkt `send()` auf, während die Admin-Oberfläche die Vorlage anzeigt und eine Vorschau bietet |

Anzeigefelder der Admin-Oberfläche (`category`, `name`, `trigger`, `variables[].description`, `variables[].group`) akzeptieren entweder einfache Zeichenketten oder `{ ns, key, defaultValue }`-Objekte, die vom passenden Namespace im Frontend in die aktive UI-Sprache übersetzt werden. Wenn ein einziger Nachrichtentext alle deklarierten Sprachen gemeinsam enthält, setzen Sie `localeMode: 'combined'`.

### 3. Online-Bearbeitung von Texten in der Admin-Oberfläche aktivieren (`applicationTemplate`)

Standardmäßig sind registrierte Vorlagentexte im Code schreibgeschützt. Damit Administratoren unter **System settings › Notifications › Notification templates** Titel und Texte feinjustieren, Variablen einfügen und Entwürfe live in der Vorschau prüfen können, geben Sie bei der Registrierung `applicationTemplate` an:

```ts
applicationTemplate: {
  byChannel: true, // Optional: separate Versionen pro Kanaltyp + Locale speichern
  async read(locale, channelType) {
    // Aktuell gespeicherte Überschreibungen, integrierte Standardtexte und Revisionsnummer zurückgeben
    const stored = await loadOverride('orders.approved', locale, channelType);
    return {
      revision: stored.revision,
      defaults: defaultText(locale, channelType),
      overrides: stored.overrides, // { title?, body? }
    };
  },
  async save(locale, overrides, revision, actor, channelType) {
    // Platzhalter validieren und mit optimistischem Sperren über revision speichern
    if (!isValidPlaceholders(overrides)) return 'invalid';
    const updated = await saveOverride({
      id: 'orders.approved',
      locale,
      channelType,
      overrides,
      expectedRevision: revision,
      updatedBy: actor?.userId,
    });
    return updated ? 'saved' : 'conflict';
  },
  sample(locale, source, channelType) {
    // Synthetische Beispieldaten mit derselben Rendering-Logik in source einsetzen (für Entwurfsvorschau)
    return renderWithData(source, { orderNo: 'ORD-2026-0001' }, channelType);
  },
}
```

- Das Leeren von `title` oder `body` in der Admin-Oberfläche stellt den integrierten Standardtext wieder her. Speicheranfragen aus der Admin-Oberfläche senden `revision` mit, um gleichzeitige Überschreibungen zu verhindern; die Rückgabe von `'conflict'` führt zu HTTP `409`.
- Das Persistieren von Überschreibungen und deren Anwendung bei der Zustellung liegt in der Verantwortung des Vorlagen-Anbieters: `content()` sollte vor dem Rendern eine eventuell gespeicherte Überschreibung einlesen.

## Benachrichtigungskanäle erweitern

Benutzerdefinierte Benachrichtigungskanäle registrieren eine Klasse beim Kern, die das Interface `ChannelInstance` implementiert – eine Vererbung von einer abstrakten Basisklasse ist nicht erforderlich. Die Kernlaufzeit übernimmt automatisch das Caching pro Kanalinstanz, die Queue-Steuerung, Leases und Wiederholungen.

### 1. Minimalen benutzerdefinierten Kanal implementieren und registrieren

Ein minimaler eigener Kanal definiert eine statische Eigenschaft `type`, optional ein synchrones `validateConfig()` sowie drei Instanzmethoden: `validateMessage()`, `prepare()` und `send()`:

```ts
// server/channels/team-webhook.ts
import {
  notificationExtensionRegistryToken,
  type ChannelConfig,
  type ChannelContext,
  type ChannelInstance,
  type ChannelPreparationInput,
  type ChannelSendInput,
  type ChannelSendResult,
  type ValidatedChannelMessage,
} from '@nocobase/app-plugin-notification/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

export interface TeamWebhookConfig extends ChannelConfig {
  readonly type: 'team-webhook';
  readonly endpoint: string;
  readonly apiKey: string;
}

export interface TeamMessage {
  readonly text: string;
}

export interface TeamRecipient {
  readonly webhook: true;
}

export class TeamWebhookChannel implements ChannelInstance<
  TeamMessage,
  TeamRecipient,
  TeamMessage
> {
  static readonly type = 'team-webhook';
  static readonly label = 'Team Webhook';

  static validateConfig(config: TeamWebhookConfig): void {
    const url = new URL(config.endpoint);
    if (url.protocol !== 'https:' || url.hostname !== 'hooks.example.com') {
      throw new Error('Webhook endpoint must use a trusted HTTPS domain.');
    }
    if (!config.apiKey?.trim()) {
      throw new Error('apiKey configuration is required.');
    }
  }

  constructor(
    private readonly context: ChannelContext,
    private readonly config: TeamWebhookConfig,
  ) {}

  validateMessage(
    input: unknown,
  ): ValidatedChannelMessage<TeamMessage, TeamRecipient> {
    const text =
      input && typeof input === 'object' ? Reflect.get(input, 'text') : null;
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error('Message text must not be empty.');
    }
    return { message: { text: text.trim() }, recipients: [{ webhook: true }] };
  }

  async prepare({
    message,
  }: ChannelPreparationInput<TeamMessage, TeamRecipient>): Promise<TeamMessage> {
    return message;
  }

  async send({
    message,
    deliveryId,
    signal,
  }: ChannelSendInput<TeamMessage>): Promise<ChannelSendResult> {
    try {
      const res = await fetch(this.config.endpoint, {
        method: 'POST',
        redirect: 'error',
        signal,
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${this.config.apiKey}`,
          'x-notification-delivery-id': deliveryId,
        },
        body: JSON.stringify(message),
      });
      await res.body?.cancel();
      if (res.ok) return { status: 'accepted' };
      if (res.status >= 400 && res.status < 500) {
        return {
          status: 'failed',
          disposition: res.status === 429 ? 'same_provider' : 'never',
          error: {
            code: res.status === 429 ? 'TEAM_RATE_LIMITED' : 'TEAM_REJECTED',
            category: res.status === 429 ? 'rate_limit' : 'provider',
            message: 'The team webhook rejected the message.',
          },
        };
      }
      return {
        status: 'submission_unknown',
        error: { category: 'provider', message: 'No explicit acceptance confirmation was received.' },
      };
    } catch {
      return {
        status: 'submission_unknown',
        error: { category: 'network', message: 'Network error; delivery outcome is unknown.' },
      };
    }
  }
}

// In ServiceProvider.boot() registrieren (veraltete Methoden registerChannel / registerProvider nicht mehr verwenden)
export class TeamChannelProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'app/team-channel';

  public override boot(): Promise<void> {
    this.app.container
      .resolve(notificationExtensionRegistryToken)
      .registerChannelType(TeamWebhookChannel);
    return Promise.resolve();
  }
}

// Modulerweiterung für typisierte Nachrichten-Inferenz
declare module '@nocobase/app-plugin-notification' {
  interface NotificationChannelSchemas {
    'team-webhook': {
      readonly message: TeamMessage;
      readonly recipient: TeamRecipient;
    };
  }
}
```

`send()` muss strikt anhand der externen Antwort genau einen von drei Statuswerten zurückgeben:

| Zurückgegebener `status` | Bedeutung | Wiederholungsverhalten |
| --- | --- | --- |
| `accepted` | Externer Dienst hat die Annahme explizit bestätigt (optional mit `providerMessageId`) | Schließt die Zustellung ab |
| `failed` | Explizit abgewiesen oder nie gesendet; muss `disposition` angeben | `'same_provider'` wiederholt im konfigurierten Intervall (optional `retryAfterMs`); `'never'` schlägt sofort endgültig fehl |
| `submission_unknown` | Anfrage wurde möglicherweise ohne Bestätigung gesendet (z. B. 5xx, Timeout, Verbindungsabbruch) | **Wird niemals automatisch wiederholt**, um doppelten Versand zu verhindern |

- **Kontext und Lebenszyklus**: `ChannelContext` stellt `channelName`, `container` (zum Auflösen von Host-Services), `publicOrigin` und `publicBasePath` bereit. Implementieren Sie `initialize()` für asynchronen Verbindungsaufbau und `close()` zum Freigeben eigener Ressourcen des Kanals (schließen Sie niemals Services des Host-Containers). Deklarieren Sie `capabilities: { idempotency: { supported: true, retentionMs? } }` nur dann, wenn der externe Dienst tatsächlich anhand von `deliveryId` dedupliziert.
- **Fehlersicherheit**: Halten Sie `error.code` als stabilen Bezeichner mit maximal 64 Zeichen; Protokolle persistieren ausschließlich `code` und `category` (schreiben Sie niemals Zugangsdaten, Empfängeradressen oder rohe Drittanbieter-Antworten in Fehlerobjekte).

### 2. Integration in Benachrichtigungsvorlagen und Benutzer-Routing (`resolveUsers` und `compose`)

Ein Kanal, der lediglich die drei oben genannten Methoden implementiert, lässt sich nur über `send()` per Kanalnamen aufrufen. Damit Benachrichtigungsvorlagen über `notify()` automatisch an den Kanal routen können, ergänzen Sie drei Instanzmethoden in der Kanalklasse:

```ts
// Bei einem eigenen Kanal für interne Benutzer ergänzen:
async resolveUsers(
  userIds: readonly string[],
): Promise<ReadonlyMap<string, readonly ChatRecipient[]>> {
  // Externe IM-IDs aller Benutzer im Batch abrufen; fehlende Benutzer weglassen, damit das Framework sie als no_recipient überspringt
  return lookupChatIds(this.context.container, userIds);
}

compose(
  content: NotificationContent,
  recipients: readonly ChatRecipient[],
): ChatMessage {
  // Gerenderten Vorlagen-Titel / -Text / -Ziel in das Nachrichtenformat von send() dieses Kanals abbilden
  return {
    to: recipients,
    title: content.title,
    text: content.body,
  };
}

recipientKey(recipient: ChatRecipient): string {
  // Empfängerkennung für Filterung und geschwärzte Anzeige in den Zustellprotokollen
  return recipient.chatUserId;
}
```

- Kanäle mit festem Empfängerkreis wie Gruppen-Bots benötigen kein `resolveUsers()`; bereits die Implementierung von `compose(content)` aktiviert **Test send** auf der Admin-Einstellungsseite.

### 3. Integration in die Admin-Einstellungsoberfläche und Fehlerhinweise

Damit Administratoren den Kanal unter **System settings › Notifications › Channels** anlegen, bearbeiten, selbst prüfen und Handlungsempfehlungen bei Fehlern sehen können, ergänzen Sie eine Konfigurationsvariante sowie statische Kanal-Metadaten.

Deklarieren Sie zuerst Beschreibbarkeit und Secret-Schwärzung der Felder mit `defineConfigVariant()` aus `@nocobase/app-server/config` und hängen Sie sie an `configVariants` Ihres Plugins an:

```ts
import { defineConfigVariant } from '@nocobase/app-server/config';

export const teamWebhookVariant = defineConfigVariant({
  section: 'notification',
  group: 'channels.*',
  variant: 'team-webhook',
  fields: {
    enabled: { type: 'boolean', default: true, writable: true },
    endpoint: { type: 'string', required: true, writable: true },
    apiKey: { type: 'string', required: true, secret: true, writable: true },
  },
});
// Registrieren in defineServerPlugin({ ..., configVariants: [teamWebhookVariant] })
```

Deklarieren Sie anschließend auf der Kanalklasse die Formularfelder `fields` für die Admin-Oberfläche (unterstützt `'text' | 'secret' | 'number' | 'switch' | 'select'`, mit `optionsFrom` / `optionsWhere` zum Verweisen auf andere Konfigurationsabschnitte wie `auth.authenticators`), geschwärzte Zusammenfassungen über `summarize()`, Selbstprüfungen über `diagnose()` sowie Fehlerhinweise über `describeError()`:

```ts
static readonly fields: readonly NotificationSettingField[] = [
  { key: 'endpoint', label: 'Webhook-URL', input: 'text', required: true },
  { key: 'apiKey', label: 'API-Schlüssel', input: 'secret', required: true },
];

static summarize(config: TeamWebhookConfig): readonly ChannelConfigSummaryItem[] {
  return [
    { label: 'Endpoint', value: new URL(config.endpoint).origin },
    { label: 'API-Schlüssel', value: '***', status: config.apiKey ? 'set' : 'unset' },
  ];
}

diagnose(): readonly ChannelIssue[] {
  // Günstige, nebenwirkungsfreie Prüfung; blocksTest: true deaktiviert die Test-Schaltfläche und zeigt den Grund an
  return this.config.apiKey
    ? []
    : [{ message: 'API-Schlüssel wurde noch nicht konfiguriert.', blocksTest: true }];
}

static describeError({ code }: ChannelErrorInput): ChannelErrorGuidance | undefined {
  if (code !== 'TEAM_RATE_LIMITED') return undefined;
  return {
    summary: 'Ratenlimit der externen API überschritten',
    action: 'Versuchen Sie es später erneut oder bitten Sie den Anbieter, das Ratenkontingent für diesen Webhook zu erhöhen.',
  };
}
```

### 4. Leichtgewichtige Erweiterung: Nur einen SMS-Anbieter ergänzen

Wenn Sie lediglich eine SMS-Plattform jenseits von Alibaba Cloud und Tencent Cloud anbinden möchten, **müssen Sie keine vollständige Benachrichtigungskanal-Klasse schreiben**. Lösen Sie in `ServiceProvider.boot()` das Token `smsProviderRegistryToken` aus `@nocobase/app-plugin-notification-providers/sms` auf, um Ihren Provider zu registrieren und die Vorlagenzuordnung, Rufnummernauflösung sowie Protokollschwärzung des integrierten Kanals `type: sms` wiederzuverwenden:

```ts
import {
  maskedSecret,
  smsProviderRegistryToken,
  SmsProviderError,
} from '@nocobase/app-plugin-notification-providers/sms';

this.app.container.resolve(smsProviderRegistryToken).register({
  service: 'acme',
  validate(options) {
    if (!options.apiKey) throw new Error('acme.apiKey is required.');
  },
  summarize: (options) => [
    {
      label: 'API-Schlüssel',
      value: maskedSecret(options.apiKey),
      status: options.apiKey ? 'set' : 'unset',
    },
  ],
  create: (options) => ({
    async send({ phone, templateId, params, signName, signal }) {
      const ok = await callAcmeSms({
        apiKey: String(options.apiKey),
        phone,
        templateId,
        params,
        signName,
        signal,
      });
      if (!ok) throw new SmsProviderError('SMS_REJECTED');
      return { messageId: 'msg_123' };
    },
  }),
});
```

Nach der Registrierung konfigurieren Sie `type: sms`, `service: acme` sowie den zugehörigen Optionsblock `acme:` in `config.yml`. Eigene SMS-Provider dürfen `params` niemals protokollieren oder in Fehlermeldungen einbetten, da diese Verifizierungscodes enthalten können.

## Erweiterte Erweiterungspunkte und Laufzeitgrenzen

### Zusätzliche optionale Erweiterungspunkte

- **Gemeinsamer Transaktions-Mailer (`mailSenderFactoryToken`, `@nocobase/app-server/mailers`)**: Wenn Sie direkten Low-Level-Versand transaktionaler E-Mails ohne Benachrichtigungs-Queues oder Zustellprotokolle benötigen, rufen Sie `factory.create(name?)` auf, um einen dedizierten `MailSender` zu erhalten, der sich bei Änderungen der `mailers`-Konfiguration per Hot-Reload aktualisiert (der Aufrufer ist für den Aufruf von `close()` verantwortlich).
- **Eigene Benutzerverzeichnisse**: Wenn Sie die Standard-Plugins für Benutzer oder Verifizierung ersetzen, binden Sie `notificationUserLocalesToken` (liefert Empfänger-Locales für `notify()`) oder `userPhoneDirectoryToken` (löst verifizierte E.164-Rufnummern für SMS-Kanäle auf).
- **Serverseitige Web-Push-Hooks (`webPushServiceToken`)**: Registrieren Sie `beforeSend(name, hook)`, um vor jeder Zustellung eine fachliche Autorisierung oder Vordergrund-Unterdrückung auszuführen (benennt eine Nachricht einen nicht registrierten Hook, bricht sie sicher ab / Fail-Closed), sowie `afterSubscribe(name, hook)`, um nach dem Speichern eines Browser-Abonnements Initialisierungen durchzuführen.
- **Zugehörige Frontend-Erweiterungspunkte**: Um eigene Kanal-Icons, Testhinweise oder dedizierte Einstellungsabschnitte in der Oberfläche hinzuzufügen, verwenden Sie `notificationChannelTypesToken` und `notificationPreferenceSectionsToken` aus `@nocobase/app-plugin-notification/client`. Um Detailkarten im In-App-Posteingang oder Quellen für ausstehende Aufgaben anzupassen, nutzen Sie `inboxRenderersToken` und `inboxSourcesToken` aus `@nocobase/app-plugin-notification-in-app/client` zusammen mit dem Realtime-Topic `notifications:in-app` aus `@nocobase/app-plugin-notification-in-app/realtime`.

### Integrations- und Laufzeitgrenzen

- **Reihenfolge der Plugin-Registrierung**: In `server/plugins.ts` **muss `@nocobase/app-plugin-notification/server` vor allen Kanal-Plugins stehen**, und der [Hintergrundjobs](jobs.md)-Executor des Hosts muss verfügbar sein.
- **Live-Updates vs. Neustartgrenzen**: `notification.channels.**` (wobei `inbox` geschützt ist und nicht gelöscht werden kann), `notification.retry.*` und `notification.rateLimits.*` greifen live ohne Neustart. **`notification.jobs` (Auswahl des Hintergrundjob-Backends für die Benachrichtigungszustellung) ist online nicht beschreibbar und erfordert nach Änderungen einen Neustart.**
- **Berechtigungen und Eject**: Das Kern-Plugin registriert die Einstellungsressource `notification` mit drei Aktionen: `read`, `manage` (sensibel) und `configure` (sensibel). Wenn Sie tiefgreifende Anpassungen an integrierten Routen oder Seiten benötigen, führen Sie bei Bedarf `pnpm nocobase plugin eject notification` aus.

## Weiterführende Dokumentation

- [Hintergrundjobs](jobs.md): Der Executor und die Enterprise-Redis-Multi-Instanz-Einrichtung hinter asynchroner Benachrichtigungszustellung und begrenzten Wiederholungen
- [Realtime](realtime.md): WebSocket-Invalidierungssignale für Live-Zähler ungelesener Nachrichten im In-App-Posteingang
- [Konfiguration](configuration.md): `defineConfigVariant`, Secret-Schwärzung und Live-Aktualisierungen der Online-Konfiguration
- [Autorisierung](authorization.md): Zugriffskontrolle für die Einstellungsressource `notification`
- [Internationalisierung](i18n.md): Serverseitiges Rendern von Benachrichtigungen und Client-Sprachressourcen
- [Service-Tokens](../../reference/service-tokens.md): Kurzreferenz der Importpfade für Benachrichtigungs- und Mailer-Service-Tokens
- [Benachrichtigungen](../../../manual/foundation/notifications.md): Administratorleitfaden für integrierte Kanäle, Vorlagenvorschau, Zustellprotokolle und persönliche Einstellungen
- [E-Mail](../../../manual/foundation/mail.md): Eigenständiges Postfach-Synchronisations-Plugin für persönliche und Team-E-Mail-Verläufe
