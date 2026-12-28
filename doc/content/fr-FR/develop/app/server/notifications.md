---
title: Notifications
metaDescription: "Développez les capacités de notification côté serveur dans NocoBase 3 : appelez notify(), send() et sendTransient() et suivez le statut d'envoi, étendez les modèles de notification (avec texte modifiable en ligne et variantes par canal) et créez des canaux de notification via ChannelInstance, defineConfigVariant et smsProviderRegistryToken."
---

Le modèle par défaut de NocoBase 3 embarque le cœur de notifications ainsi que des canaux intégrés incluant la boîte de réception interne, les e-mails, les SMS, les bots de groupe et les notifications push navigateur. Le développement côté serveur s'articule autour de trois axes : **envoyer des notifications et suivre leur statut**, **étendre les modèles de notification** et **étendre les canaux de notification**.

> [!TIP]
> Pour configurer les canaux intégrés, consulter les journaux d'envoi ou gérer les préférences personnelles dans l'interface d'administration, consultez [Notifications](../../../manual/foundation/notifications.md). Pour permettre aux membres de connecter des boîtes aux lettres personnelles ou d'équipe afin d'envoyer et recevoir des fils d'e-mails, consultez [Messagerie](../../../manual/foundation/mail.md). Pour les codes de vérification SMS et la liaison de numéro de téléphone, privilégiez le plugin de vérification lorsque `@nocobase/app-plugin-verification` est installé.

## Envoyer des notifications et suivre leur statut

Résolvez `notificationServiceToken` (`@nocobase/app-plugin-notification/server`) depuis le conteneur et choisissez la méthode adaptée au type de destinataire et à la sensibilité du contenu :

| Méthode | Destinataires | Mécanisme de livraison et cas d'usage |
| --- | --- | --- |
| `notify(kind, input)` | Identifiants d'utilisateurs internes | **Recommandé**. Achemine selon la politique du modèle de notification et les préférences utilisateur, relance de façon asynchrone via [Tâches en arrière-plan](jobs.md) et enregistre les journaux d'envoi |
| `send(input)` | Adresses natives ou webhooks de groupe | Cible directement des canaux nommés ; adapté aux adresses e-mail externes, numéros de téléphone ou bots de groupe fixes |
| `sendTransient(input)` | Adresses natives | **Non persisté, non mis en file, non relancé automatiquement**. À réserver exclusivement aux justificatifs sensibles à usage unique ou aux liens de connexion temporaires |

```ts
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';

const notifications = app.container.resolve(notificationServiceToken);

// 1. Pour les utilisateurs du système : utilisez un modèle de notification (recommandé)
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

// 2. Pour les adresses externes ou bots de groupe fixes : envoyez directement par nom de canal
await notifications.send({
  idempotencyKey: `deploy:${releaseId}`,
  messages: {
    'ops-feishu': {
      title: 'Déploiement terminé',
      text: `La version ${releaseTag} est désormais en ligne.`,
      target: { type: 'url', url: 'https://apps.example.com/deployments/42' },
    },
  },
});

// 3. Justificatifs sensibles à usage unique : envoi direct en mémoire uniquement (ne jamais utiliser notify / send)
const [result] = await notifications.sendTransient({
  channel: 'system-sms',
  message: {
    to: '+8613800138000',
    template: 'code',
    params: { code: oneTimeCode },
  },
});
```

- **Idempotence et protection contre les conflits** : les événements dupliqués doivent réutiliser la même `idempotencyKey`. Réutiliser la même clé avec des destinataires, données ou charges utiles différents lève `NotificationIdempotencyConflictError` (`IDEMPOTENCY_KEY_CONFLICT`).
- **Liens profonds et attribution de source** : transmettez dans `target` des chemins internes relatifs sans le préfixe de montage du déploiement ; une fois `app.publicOrigin` configuré, la plateforme construit automatiquement l'URL complète `targetUrl` pour les modèles d'e-mails. `source.label` sert à la recherche et à l'affichage dans les journaux d'envoi ; ne le placez pas dans le corps du message.
- **Suivi du statut et nouvelles tentatives** : une mise en file réussie ne signifie pas que le message a été délivré. Suivez l'état d'envoi avec `getByIdempotencyKey()`, `getNotification()` et `onStatusChanged()`. Seuls les envois en statut terminal `failed` peuvent être relancés via `retryDelivery({ deliveryId, reason })` ; pour les résultats `unknown` dus à des délais réseau dépassés, vérifiez d'abord le résultat externe avant de décider d'un nouvel envoi.

## Étendre les modèles de notification

Les **modèles de notification (désignés par `kind` dans le code et les API)** sont enregistrés dans le code par le module propriétaire de l'événement métier. Une fois enregistrés, ils apparaissent automatiquement sous **Paramètres système › Notifications › Modèles de notification** et **Paramètres personnels › Notifications**.

### 1. Enregistrer un modèle de notification de base

Dans `ServiceProvider.boot()`, résolvez `notificationTemplateRegistryToken` (alias `notificationKindRegistryToken`), appelez `register()` et exécutez le callback de désenregistrement retourné dans `shutdown()` :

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
      category: 'Commandes',
      categoryKey: 'orders',
      name: 'Commande approuvée',
      trigger: 'Envoyé lorsqu’une commande est approuvée',
      recipients: 'Responsable de la commande',
      businessRule: 'Déclenché à chaque fin de validation',
      locales: ['en-US', 'zh-CN'],
      languagePolicy: 'Envoyé dans la langue du destinataire, avec repli en anglais par défaut',
      variables: [{ name: 'orderNo', description: 'Numéro de commande' }],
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

- **Exigences sur `content()` et `sample`** : `content()` doit être une fonction pure (retournant uniquement `{ title, body, html? }`, sans requête en base de données ni appel d'API externe). Vous devez également fournir des données d'aperçu synthétiques via `sample` (ou fournir `render` / `applicationTemplate`) ; sinon `register()` lève une erreur de validation.
- **`categoryKey`** : utilisé pour filtrer les messages internes par catégorie. Lorsqu'il est omis, il est dérivé du texte par défaut de `category` ; définissez-le explicitement si le libellé affiché est susceptible d'évoluer.

### 2. Contrôler les modes de routage par canal et les langues

Les modèles de notification prennent en charge trois modes de déclaration de canaux selon le scénario métier :

| Mode | Syntaxe de `channelSelection` et `channels` | Cas d'usage |
| --- | --- | --- |
| **Préférences utilisateur (par défaut)** | Omis ou `'recipient'`, `channels: { 'in-app': 'required', email: 'on', 'web-push': 'off' }` | Alertes utilisateur standard ; `'required'` est toujours envoyé, `'on'` / `'off'` sont configurables par l'utilisateur, et **`in-app` est toujours obligatoire** |
| **Choisi par l'expéditeur** | `channelSelection: 'sender'`, `channels: ['in-app', 'email']` | Les canaux sont décidés à chaque envoi par les règles métier ou des nœuds de workflow ; `notify()` exige `channelTypes` et le modèle n'apparaît pas dans les préférences personnelles |
| **Catalogue uniquement** | `channels: () => [...]` accompagné de `render(locale, 'definition' \| 'sample', channelType?)` | Cible des adresses e-mail externes sans compte utilisateur (comme les invitations d'utilisateurs) ; le code métier appelle directement `send()` tandis que l'interface d'administration affiche et prévisualise le modèle |

Les champs d'affichage de l'interface d'administration (`category`, `name`, `trigger`, `variables[].description`, `variables[].group`) acceptent soit des chaînes brutes, soit des objets `{ ns, key, defaultValue }` traduits à partir de la ressource de namespace correspondante du frontend pour la langue active de l'interface. Si un même corps de notification réunit ensemble toutes les langues déclarées, définissez `localeMode: 'combined'`.

### 3. Activer l'édition en ligne du texte dans l'interface d'administration (`applicationTemplate`)

Par défaut, le texte d'un modèle enregistré dans le code est en lecture seule. Pour permettre aux administrateurs d'ajuster titres et contenus, d'insérer des variables et de prévisualiser les brouillons en direct dans **Paramètres système › Notifications › Modèles de notification**, fournissez `applicationTemplate` lors de l'enregistrement :

```ts
applicationTemplate: {
  byChannel: true, // Optionnel : stocke des versions distinctes par type de canal + langue
  async read(locale, channelType) {
    // Retourne les surcharges persistées actuelles, les valeurs par défaut intégrées et le numéro de révision
    const stored = await loadOverride('orders.approved', locale, channelType);
    return {
      revision: stored.revision,
      defaults: defaultText(locale, channelType),
      overrides: stored.overrides, // { title?, body? }
    };
  },
  async save(locale, overrides, revision, actor, channelType) {
    // Valide les variables et enregistre avec verrouillage optimiste par révision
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
    // Substitue des données d'exemple synthétiques dans source avec la même logique de rendu (pour l'aperçu du brouillon)
    return renderWithData(source, { orderNo: 'ORD-2026-0001' }, channelType);
  },
}
```

- Effacer `title` ou `body` dans l'interface d'administration rétablit le texte intégré par défaut. Les enregistrements effectués par les administrateurs incluent `revision` pour empêcher les écrasements concurrents ; retourner `'conflict'` fait répondre l'API en HTTP `409`.
- La persistance des surcharges et leur application au moment de l'envoi incombent au contributeur du modèle : `content()` doit lire toute surcharge enregistrée avant de produire le rendu.

## Étendre les canaux de notification

Les canaux de notification personnalisés enregistrent auprès du cœur une classe implémentant l'interface `ChannelInstance` — aucun héritage de classe de base abstraite n'est requis. Le runtime cœur gère automatiquement la mise en cache des instances par canal, la planification des files, les baux et les nouvelles tentatives.

### 1. Implémenter et enregistrer un canal personnalisé minimal

Un canal personnalisé minimal définit un champ statique `type`, une méthode statique synchrone optionnelle `validateConfig()` et trois méthodes d'instance : `validateMessage()`, `prepare()` et `send()` :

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
  static readonly label = 'Webhook d’équipe';

  static validateConfig(config: TeamWebhookConfig): void {
    const url = new URL(config.endpoint);
    if (url.protocol !== 'https:' || url.hostname !== 'hooks.example.com') {
      throw new Error('L’endpoint webhook doit utiliser un domaine HTTPS de confiance.');
    }
    if (!config.apiKey?.trim()) {
      throw new Error('La configuration apiKey est obligatoire.');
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
      throw new Error('Le texte du message ne doit pas être vide.');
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
            message: 'Le webhook d’équipe a rejeté le message.',
          },
        };
      }
      return {
        status: 'submission_unknown',
        error: { category: 'provider', message: 'Aucune confirmation explicite d’acceptation n’a été reçue.' },
      };
    } catch {
      return {
        status: 'submission_unknown',
        error: { category: 'network', message: 'Erreur réseau ; le résultat de la livraison est inconnu.' },
      };
    }
  }
}

// Enregistrez dans ServiceProvider.boot() (les anciens registerChannel / registerProvider sont obsolètes)
export class TeamChannelProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'app/team-channel';

  public override boot(): Promise<void> {
    this.app.container
      .resolve(notificationExtensionRegistryToken)
      .registerChannelType(TeamWebhookChannel);
    return Promise.resolve();
  }
}

// Augmentation de module pour l'inférence typée des messages
declare module '@nocobase/app-plugin-notification' {
  interface NotificationChannelSchemas {
    'team-webhook': {
      readonly message: TeamMessage;
      readonly recipient: TeamRecipient;
    };
  }
}
```

`send()` doit retourner l'un des trois statuts suivants strictement en fonction de la réponse externe :

| `status` retourné | Signification | Comportement de nouvelle tentative |
| --- | --- | --- |
| `accepted` | Le service externe a confirmé explicitement l'acceptation (peut inclure `providerMessageId`) | Clôture la livraison |
| `failed` | Rejeté explicitement ou jamais envoyé ; doit préciser `disposition` | `'same_provider'` relance selon l'intervalle configuré (`retryAfterMs` optionnel) ; `'never'` échoue immédiatement de manière définitive |
| `submission_unknown` | La requête a peut-être été envoyée sans confirmation (erreur 5xx, délai dépassé, coupure) | **Jamais relancé automatiquement**, afin d'éviter les envois en double |

- **Contexte et cycle de vie** : `ChannelContext` fournit `channelName`, `container` (pour résoudre les services de l'hôte), `publicOrigin` et `publicBasePath`. Implémentez `initialize()` pour l'initialisation asynchrone des connexions et `close()` pour libérer les ressources détenues par le canal (ne fermez jamais les services du conteneur hôte). Ne déclarez `capabilities: { idempotency: { supported: true, retentionMs? } }` que lorsque le service externe déduplique réellement sur `deliveryId`.
- **Sécurité des erreurs** : veillez à ce que `error.code` reste un identifiant stable d'au plus 64 caractères ; les journaux ne persistent que `code` et `category` (n'écrivez jamais d'identifiants, d'adresses de destinataires ni de réponses brutes de tiers dans les erreurs).

### 2. Intégrer aux modèles de notification et au routage utilisateur (`resolveUsers` et `compose`)

Un canal qui n'implémente que les trois méthodes ci-dessus ne peut être invoqué que via `send()` par nom de canal. Pour que les modèles de notification s'y acheminent automatiquement via `notify()`, ajoutez trois méthodes d'instance sur la classe du canal :

```ts
// À ajouter à un canal personnalisé ciblant des utilisateurs internes :
async resolveUsers(
  userIds: readonly string[],
): Promise<ReadonlyMap<string, readonly ChatRecipient[]>> {
  // Recherche par lots l'identifiant de messagerie externe de chaque utilisateur ; omettez les utilisateurs absents afin que le framework les ignore en no_recipient
  return lookupChatIds(this.context.container, userIds);
}

compose(
  content: NotificationContent,
  recipients: readonly ChatRecipient[],
): ChatMessage {
  // Transforme le titre / corps / cible rendus du modèle au format de message attendu par send()
  return {
    to: recipients,
    title: content.title,
    text: content.body,
  };
}

recipientKey(recipient: ChatRecipient): string {
  // Identifiant de destinataire utilisé pour le filtrage et l'affichage masqué dans les journaux d'envoi
  return recipient.chatUserId;
}
```

- Les canaux à audience fixe comme les bots de groupe n'ont pas besoin de `resolveUsers()` ; implémenter `compose(content)` seul suffit à activer **Test d'envoi** sur la page de paramètres d'administration.

### 3. Intégrer à l'interface de paramètres d'administration et à l'aide au diagnostic d'erreur

Pour permettre aux administrateurs d'ajouter, de modifier, de diagnostiquer et de consulter les recommandations d'erreur du canal dans **Paramètres système › Notifications › Canaux**, ajoutez une variante de configuration et des métadonnées statiques sur le canal.

Tout d'abord, déclarez la modifiabilité des champs et le masquage des secrets avec `defineConfigVariant()` depuis `@nocobase/app-server/config`, puis attachez-la à `configVariants` de votre plugin :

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
// À enregistrer dans defineServerPlugin({ ..., configVariants: [teamWebhookVariant] })
```

Ensuite, déclarez sur la classe du canal les champs de formulaire d'administration `fields` (prenant en charge `'text' | 'secret' | 'number' | 'switch' | 'select'`, avec `optionsFrom` / `optionsWhere` pour référencer d'autres sections de configuration comme `auth.authenticators`), les résumés masqués via `summarize()`, les auto-contrôles via `diagnose()` et les guides d'erreur via `describeError()` :

```ts
static readonly fields: readonly NotificationSettingField[] = [
  { key: 'endpoint', label: 'URL du webhook', input: 'text', required: true },
  { key: 'apiKey', label: 'Clé API', input: 'secret', required: true },
];

static summarize(config: TeamWebhookConfig): readonly ChannelConfigSummaryItem[] {
  return [
    { label: 'Endpoint', value: new URL(config.endpoint).origin },
    { label: 'Clé API', value: '***', status: config.apiKey ? 'set' : 'unset' },
  ];
}

diagnose(): readonly ChannelIssue[] {
  // Vérification légère sans effet de bord ; blocksTest: true désactive le bouton de test et affiche le motif
  return this.config.apiKey
    ? []
    : [{ message: 'La clé API n’a pas encore été configurée.', blocksTest: true }];
}

static describeError({ code }: ChannelErrorInput): ChannelErrorGuidance | undefined {
  if (code !== 'TEAM_RATE_LIMITED') return undefined;
  return {
    summary: 'Limite de débit de l’API externe dépassée',
    action: 'Réessayez plus tard ou contactez le fournisseur pour augmenter le quota de ce webhook.',
  };
}
```

### 4. Extension légère : ajouter uniquement un fournisseur SMS

Si vous souhaitez uniquement intégrer une plateforme SMS autre qu'Alibaba Cloud et Tencent Cloud, **vous n'avez pas besoin d'écrire une classe de canal de notification complète**. Résolvez `smsProviderRegistryToken` depuis `@nocobase/app-plugin-notification-providers/sms` dans `ServiceProvider.boot()` pour enregistrer votre fournisseur et réutiliser la correspondance de modèles, la résolution des numéros de téléphone et le masquage des journaux du canal intégré `type: sms` :

```ts
import {
  maskedSecret,
  smsProviderRegistryToken,
  SmsProviderError,
} from '@nocobase/app-plugin-notification-providers/sms';

this.app.container.resolve(smsProviderRegistryToken).register({
  service: 'acme',
  validate(options) {
    if (!options.apiKey) throw new Error('acme.apiKey est obligatoire.');
  },
  summarize: (options) => [
    {
      label: 'Clé API',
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

Après l'enregistrement, configurez `type: sms`, `service: acme` et le bloc d'options `acme:` correspondant dans `config.yml`. Les fournisseurs SMS personnalisés ne doivent jamais journaliser ni inclure `params` dans les messages d'erreur, car ils peuvent contenir des codes de vérification.

## Points d'extension avancés et contraintes d'exécution

### Points d'extension optionnels supplémentaires

- **Expéditeur d'e-mails transactionnels partagé (`mailSenderFactoryToken`, `@nocobase/app-server/mailers`)** : lorsque vous avez besoin d'un envoi direct bas niveau d'e-mails transactionnels sans file de notification ni journaux d'envoi, appelez `factory.create(name?)` pour obtenir un `MailSender` dédié qui se recharge à chaud avec la configuration `mailers` (l'appelant est responsable d'appeler `close()`).
- **Annuaires utilisateurs personnalisés** : si vous remplacez les plugins par défaut d'utilisateurs ou de vérification, liez `notificationUserLocalesToken` (qui fournit les langues des destinataires pour `notify()`) ou `userPhoneDirectoryToken` (qui résout les numéros de téléphone E.164 vérifiés pour les canaux SMS).
- **Hooks serveur Web Push (`webPushServiceToken`)** : enregistrez `beforeSend(name, hook)` pour exécuter une autorisation métier ou une suppression au premier plan avant chaque envoi (si un message désigne un hook non enregistré, il échoue de manière sécurisée par défaut), et `afterSubscribe(name, hook)` pour exécuter une initialisation après l'enregistrement d'un abonnement navigateur.
- **Points d'extension frontend associés** : pour ajouter des icônes de canal personnalisées, des indications de test ou des sections de préférences dédiées dans l'interface, utilisez `notificationChannelTypesToken` et `notificationPreferenceSectionsToken` depuis `@nocobase/app-plugin-notification/client`. Pour personnaliser les cartes de détail de la boîte de réception interne ou les sources de tâches en attente des modèles, utilisez `inboxRenderersToken` et `inboxSourcesToken` depuis `@nocobase/app-plugin-notification-in-app/client` avec le topic temps réel `notifications:in-app` de `@nocobase/app-plugin-notification-in-app/realtime`.

### Contraintes d'intégration et d'exécution

- **Ordre d'enregistrement des plugins** : dans `server/plugins.ts`, `@nocobase/app-plugin-notification/server` **doit apparaître avant tous les plugins de canaux**, et l'exécuteur de [Tâches en arrière-plan](jobs.md) de l'hôte doit être disponible.
- **Mises à jour à chaud vs limites nécessitant un redémarrage** : `notification.channels.**` (où `inbox` est protégé et ne peut pas être supprimé), `notification.retry.*` et `notification.rateLimits.*` prennent effet à chaud sans redémarrage. **`notification.jobs` (qui sélectionne le backend de tâches en arrière-plan utilisé pour l'envoi des notifications) n'est pas modifiable en ligne et nécessite un redémarrage après modification.**
- **Permissions et éjection** : le plugin cœur enregistre la ressource de paramètres `notification` avec trois actions : `read`, `manage` (sensible) et `configure` (sensible). Lorsque vous avez besoin d'une personnalisation avancée des routes ou pages intégrées, exécutez `pnpm nocobase plugin eject notification` pour les éjecter à la demande.

## Documentation associée

- [Tâches en arrière-plan](jobs.md) : l'exécuteur et la configuration multi-instances Redis Enterprise sous-jacents à l'envoi asynchrone des notifications et aux tentatives bornées
- [Temps réel](realtime.md) : signaux d'invalidation WebSocket alimentant en direct les badges de messages non lus de la boîte de réception interne
- [Configuration](configuration.md) : `defineConfigVariant`, masquage des secrets et mises à jour de configuration en ligne à chaud
- [Autorisation](authorization.md) : contrôle d'accès sur la ressource de paramètres `notification`
- [Internationalisation](i18n.md) : rendu des notifications côté serveur et ressources de langue côté client
- [Service tokens](../../reference/service-tokens.md) : référence rapide des chemins d'importation des ServiceTokens de notifications et de messagerie
- [Notifications](../../../manual/foundation/notifications.md) : guide administrateur pour la configuration des canaux intégrés, les aperçus de modèles, les journaux d'envoi et les préférences personnelles
- [Messagerie](../../../manual/foundation/mail.md) : plugin autonome de synchronisation de boîtes aux lettres pour les échanges d'e-mails personnels et d'équipe
