---
title: Développement d'extensions
metaDescription: "Étendre les validations NocoBase 3 dans le code d'application ou de plugin : entrées du centre de validation, actions personnalisées, événements de notification, nœuds personnalisés et contrôle programmatique."
---

Au-delà des fichiers de paquet, des hooks métier et des pages de formulaire personnalisées, les applications et plugins peuvent personnaliser les entrées du centre de validation, ajouter des actions et événements de notification personnalisés, enregistrer des types de nœuds personnalisés et démarrer ou interrompre des demandes par programmation.

## Personnaliser les entrées du centre de validation et réutiliser les composants

Le centre de validation (`/approvals`) apparaît par défaut dans le menu principal avec un compteur de tâches en attente :

- Masquez l'entrée du menu principal dans `client/config/app-menu.ts` avec `hide('@nocobase/app-plugin-approvals:approvals')`.
- Affichez un bouton avec badge de tâches en attente dans l'en-tête en ajoutant `headerAction('approval-flows-todo')` dans `client/config/header-menu.ts`.
- Réutilisez `ApprovalTaskBoxView` et `useTaskCounts` depuis `@nocobase/app-plugin-approvals/client` dans des pages personnalisées sans surcharger les pages ni les routes intégrées des validations.

## Actions de validation personnalisées

Lorsque les actions intégrées ne suffisent pas — par exemple pour permettre à la finance de poser une question à un réviseur précédent sans renvoyer la demande — étendez les validations en trois étapes (prises en charge en Community comme en Pro) : enregistrez l'action côté serveur, enregistrez le bouton côté client, puis activez-la dans la version de validation. Consultez l'application d'exemple exécutable [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim).

![La finance sélectionne un réviseur précédent et rédige une question dans la boîte de dialogue d'action personnalisée de l'espace de travail à deux volets](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-dialog-20261225.webp)

![Une fois la réponse du responsable envoyée, l'échange apparaît dans la chronologie d'activité à droite](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-activity-20261225.webp)

### Enregistrer l'action côté serveur

Appelez `registerApprovalAction` dans le `boot()` de votre provider serveur (en enregistrant au préalable tout événement de notification nécessaire avec `registerApprovalNoticeEvent`) :

```ts
// server/providers/expense-feedback.ts (extrait de l'application d'exemple)
import type { Application } from '@nocobase/app-server/application';
import {
  ApprovalFlowsError,
  registerApprovalAction,
  registerApprovalNoticeEvent,
  type ApprovalActionContext,
} from '@nocobase/app-plugin-approvals/server';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

function earlierReviewers(context: ApprovalActionContext): string[] {
  return [
    ...new Set(
      context.tasks
        .filter(
          (t) =>
            t.kind !== 'cc' &&
            t.nodeKey !== context.node.key &&
            t.status !== 'pending' &&
            !t.auto &&
            t.assigneeId &&
            t.assigneeId !== context.actorId &&
            context.participants.has(t.assigneeId),
        )
        .map((t) => t.assigneeId as string),
    ),
  ];
}

export default class ExpenseFeedbackProvider extends ServiceProvider<Application> {
  readonly name = 'app/expense-feedback';

  override async boot(): Promise<void> {
    await registerApprovalNoticeEvent(this.app, {
      event: 'expense.infoRequested',
      context: 'cc',
      contributor: 'approvals-expense-claim',
      contributorLabel: 'Expense claims',
      name: 'Information requested',
      trigger: 'A finance reviewer asks you about a claim',
      recipients: 'The earlier reviewer who was asked',
      locales: ['en-US'],
      variables: [],
      defaults: () => ({
        title: '{{actor.nickname}} asks about “{{document.title}}”',
        body: '{{actor.nickname}} needs more information about {{approval.name}} “{{document.title}}”. Open it to answer: {{document.url}}',
      }),
    });

    registerApprovalAction(this.app, {
      key: 'expense.requestInfo',
      label: { 'en-US': 'Request info', 'zh-CN': '请求补充说明' },
      target: 'task',
      nodes: ['approve'],
      roles: ['assignee'],
      statuses: ['running'],
      bumpRevision: false,
      schema: z.strictObject({
        recipientId: z.string().min(1),
        comment: z.string().trim().min(1).max(2000),
      }),
      available: (ctx) => earlierReviewers(ctx).map((userId) => ({ id: userId, userId })),
      execute: (ctx, input) => {
        if (!earlierReviewers(ctx).includes(input.recipientId)) {
          throw new ApprovalFlowsError('INVALID_ARGUMENT', 'Ask someone who reviewed an earlier step.');
        }
        return {
          data: { recipientId: input.recipientId, comment: input.comment },
          notify: { event: 'expense.infoRequested', userIds: [input.recipientId], comment: input.comment },
        };
      },
    });
  }
}
```

| Option | Description |
| --- | --- |
| `key` / `label` | Clé unique préfixée par espace de noms et libellés localisés |
| `target` | `task` (tâche de l'utilisateur courant) ou `document` (ensemble de la demande) |
| `nodes` / `roles` / `statuses` | Types de nœuds (`approve` / `handle`), rôles (`applicant` / `assignee` / `cc` / `admin`) et statuts de demande concernés |
| `bumpRevision` | Indique si l'exécution incrémente la révision de la demande (obligeant les appelants à fournir la révision ouverte) |
| `schema` | Schéma Zod validant les données d'entrée de l'action |
| `available` | Fonction pure facultative renvoyant la disponibilité ou les choix proposés ; une liste vide masque le bouton |
| `execute` | Revalide les entrées et renvoie les données publiques `data` pour la chronologie ainsi qu'un `notify` facultatif ; ne doit ni modifier les tâches/le routage ni produire d'effets de bord externes (les précontrôles font un rollback) |
| `switchKey` | Clé facultative permettant de partager l'interrupteur de nœud avec une action appariée (par exemple, la réponse partage l'interrupteur de la demande d'information) |

> [!NOTE]
> Lors d'un enregistrement depuis un provider applicatif, ne désenregistrez pas dans `shutdown()` : les enregistrements sont libérés avec le conteneur de l'application, et un désenregistrement anticipé empêcherait `approvals test` de détecter les actions enregistrées.

### Enregistrer le bouton côté client

Appelez `registerApprovalActionButton` pendant le `register()` côté client avec la même clé `key` :

```ts
import { registerApprovalActionButton } from '@nocobase/app-plugin-approvals/client';
import { AnswerInfoForm, RequestInfoActivity, RequestInfoForm } from './expense-feedback-forms.js';

registerApprovalActionButton({
  key: 'expense.requestInfo',
  label: { 'en-US': 'Request info', 'zh-CN': '请求补充说明' },
  position: 'taskMore',
  form: RequestInfoForm,
  activity: RequestInfoActivity,
});
registerApprovalActionButton({
  key: 'expense.answerInfo',
  label: { 'en-US': 'Answer request', 'zh-CN': '回复补充说明' },
  position: 'header',
  form: AnswerInfoForm,
});
```

`position` accepte `task`, `taskMore` ou `header`. Omettez `form` pour utiliser le champ de commentaire par défaut ; fournissez un `form` personnalisé pour afficher les choix issus de `available`, et `activity` pour personnaliser le rendu dans la chronologie.

### Activer dans une version de validation et tester

Activez l'action sous `actions.extensions` sur le nœud cible dans `flow.json` (ou sous les actions autorisées du concepteur Pro ; les actions appariées utilisant `switchKey` n'ont pas besoin d'entrée distincte) :

```json
{
  "key": "fin",
  "type": "approve",
  "name": "node.fin",
  "assignee": { "type": "env" },
  "actions": {
    "return": ["applicant", "previous"],
    "extensions": { "expense.requestInfo": true }
  }
}
```

Exécutez `pnpm nocobase approvals check` (sans `--offline`) pour vérifier que l'action est enregistrée et valide pour ce type de nœud (les actions non enregistrées échouent à la validation). Dans `tests/*.test.json`, exercez les actions personnalisées avec `executeAction` (en référençant les acteurs via `{ "$user": "mike" }` et les événements enregistrés via `{ "$event": "request" }`) ; comme `pnpm nocobase approvals test` démarre l'application pour charger les extensions, exécutez d'abord `pnpm nocobase config init`.

### Appeler depuis les API HTTP

Les détails d'une demande listent les actions personnalisées disponibles sous `actions.extensions` :

- **Précontrôle** : `POST /api/approvalFlows/documents/{id}/precheck` avec `event: "extension"`, `key`, `input`, l'ID de tâche (pour les cibles `task`) et la révision courante.
- **Exécution** : remplacez `event` par un `requestId` d'idempotence unique. Rejouer le même `requestId` renvoie le détail courant accompagné d'un en-tête `Idempotency-Replayed: true`.

## Événements de notification personnalisés

Enregistrez des événements de notification de validation personnalisés (comme des rappels d'échéance ou des notifications d'actions personnalisées) pendant `boot()` :

```ts
import { registerApprovalNoticeEvent } from '@nocobase/app-plugin-approvals/server';

this.handle = await registerApprovalNoticeEvent(this.app, {
  event: 'expense.overdue',
  context: 'todo', // Hérite la sémantique de rôle destinataire d'un événement intégré
  contributor: 'expense-plugin',
  contributorLabel: 'Expense',
  name: 'Claim overdue',
  trigger: 'A claim exceeds its review SLA',
  recipients: 'Current reviewer',
  locales: ['en-US'],
  variables: [],
  defaults: () => ({
    title: 'Overdue: {{document.title}}',
    body: 'Please review {{document.title}}: {{document.url}}',
  }),
});
```

Les événements enregistrés apparaissent automatiquement dans les modèles de notification système et dans le concepteur Pro. Après validation de votre transaction métier, appelez `handle.notify({ documentId, taskId, factId, variables })` (passez `taskId` pour les événements liés à une tâche, omettez-le pour les événements destinés au demandeur, et réutilisez `factId` en cas de relance) ; Approvals résout automatiquement les destinataires, les surcharges de la version verrouillée, les langues, les champs visibles et les canaux. Appelez `handle.unregister()` dans `shutdown()`.

## Nœuds de flux personnalisés

Au-delà des nœuds intégrés `approve`, `handle`, `branch` et `cc`, les plugins peuvent enregistrer des types de nœuds de flux personnalisés (étapes de plugin) tels que des contrôles de conformité externes ou des sous-flux imbriqués. Enregistrez le même `type` côté serveur et côté client avant d'importer des validations, et maintenez ces deux enregistrements chargés pendant toute la durée de vie des versions qui les utilisent.

### Format de configuration du nœud

Dans `flow.json`, une étape de plugin utilise les champs standards `key`, `name` et `description` (facultatif), et stocke ses paramètres propres dans `config`. N'ajoutez ni colonne dans `permissions.json` ni entrée dans `env.json`, sauf si le type de nœud déclare `envUsers` :

```json
{
  "type": "verification",
  "key": "vendor",
  "name": "Verify vendor",
  "config": "Procurement"
}
```

### Enregistrer côté serveur et reprendre l'exécution

Dans le `ServiceProvider.register()` serveur de votre plugin (après l'enregistrement des services d'Approvals), résolvez `approvalExtensionsToken` depuis `@nocobase/app-plugin-approvals/server/tokens` et appelez `registry.nodeTypes.set(type, definition)`. Reprenez ensuite les nœuds en attente via `kernel.resumeNode(...)` issu de `approvalEngineToken` :

```ts
import {
  approvalEngineToken,
  approvalExtensionsToken,
} from '@nocobase/app-plugin-approvals/server/tokens';

// 1. Enregistrer le type de nœud une fois par application dans Provider.register()
const registry = app.container.resolve(approvalExtensionsToken);
registry.nodeTypes.set('verification', {
  type: 'verification',
  schema: { type: 'string', minLength: 1 },
  outcomes: ['verified', 'unconfirmed'],
  resultFields: () => ({ score: 'number' }),
  compile: (team) => String(team).trim(),
  async preview(team) {
    return { description: String(team), outcome: 'verified', values: { score: 90 } };
  },
  async enter({ db, nodeRun, compiled, afterCommit }) {
    await saveVerification(db, String(nodeRun.id), compiled);
    afterCommit(() => notifyTeam(String(nodeRun.id)));
    return { kind: 'wait' };
  },
  async leave({ db, nodeRun }, reason) {
    await closeVerification(db, String(nodeRun.id), reason);
  },
  async view(run, viewer) {
    return visibleVerification(String(run.id), viewer.id);
  },
});

// 2. Reprendre une étape asynchrone lorsque le travail externe s'achève (réutilisez requestId en cas de relance)
const { kernel } = app.container.resolve(approvalEngineToken);
await kernel.resumeNode({
  nodeRunId,
  requestId,
  result: { kind: 'complete', outcome: 'verified', values: { score: 90 } },
});
```

Contrats clés :

- **Validation et expressions en aval** : validez `config` via le schéma JSON `schema` et la fonction facultative `check(config, context)` (avec accès en lecture seule à `context.flow` et `context.documentModel`). Exposez `outcomes` et `resultFields(config)` afin que les branches ultérieures puissent évaluer `steps.vendor.outcome == "verified"` et `steps.vendor.values.score >= 80`.
- **Résultats synchrones vs asynchrones** : effectuez toutes les écritures en base dans `enter` et `leave` avec le `db` transactionnel fourni, et planifiez le travail externe via `afterCommit` ou une outbox. Les nœuds synchrones renvoient directement un résultat final depuis `enter` ; les nœuds en attente renvoient `{ kind: 'wait' }` et se terminent via `kernel.resumeNode`. Les résultats prennent en charge `complete`, `reject`, `return` et `cancel` (termine la demande en `withdrawn`) ; une fin normale appelle `leave(..., 'completed')`, tandis qu'un retrait ou une interruption appelle `leave(..., 'cancelled')`.
- **Réécriture de champs de confiance (`save`)** : un résultat `complete` peut inclure `save: { ... }` pour mettre à jour les champs et le titre du document dans la même transaction. **`save` est exécuté en confiance** — il contourne les permissions d'écriture des champs et les contrôles de propriété des pièces jointes ; autorisez et construisez donc ces correctifs exclusivement côté serveur.
- **Visibilité par lecteur et causes localisées** : ne renvoyez depuis `view(run, viewer)` (exposé côté client via `node.pluginView`) que les données autorisées pour ce lecteur. Préférez des faits structurés `cause` à un simple `comment` afin que `view` et `describe(run, { userId, locale })` adaptent la formulation à chaque destinataire sans divulguer d'informations restreintes.
- **Intervenants d'environnement et suivi du retrait** : déclarez `envUsers: { requiredWhen: { ... } }` pour stocker des intervenants par environnement dans `env.json` sous `nodes.<key>.users` (les ID résolus sont passés à `compile`) ; implémentez `hasProcessed(db, nodeRun)` afin que le travail externe compte comme première action pour les règles de retrait.
- **Types manquants et tests** : les versions référençant un type de nœud non enregistré ne peuvent pas être activées, et les demandes en cours se mettent en pause si elles atteignent un type absent. Les tests de paquet simulent la reprise avec `{"action": "resumeNode", "node": "vendor", "result": ...}`.

### Enregistrer côté client et étendre les emplacements UI

Importez `ApprovalClientNodeType`, `ApprovalSlotContext` et `useApprovalSlots` depuis `@nocobase/app-plugin-approvals/client` et composez avec les emplacements existants via `ApprovalSlotContext.Provider` :

```tsx
import {
  ApprovalSlotContext,
  useApprovalSlots,
  type ApprovalClientNodeType,
} from '@nocobase/app-plugin-approvals/client';
import { BadgeCheck } from 'lucide-react';

const verificationNode: ApprovalClientNodeType = {
  type: 'verification',
  icon: BadgeCheck,
  name: 'Vendor verification',
  description: 'Confirm vendor eligibility',
  defaultConfig: () => 'Procurement',
  summary: (team) => String(team),
  tags: () => ['External check'],
  Settings: ({ config, readOnly, onChange }) => (
    <input
      aria-label='Team'
      value={String(config)}
      readOnly={readOnly}
      onChange={(e) => onChange?.(e.target.value)}
    />
  ),
  activity: (event) => String(event.data.outcome ?? 'Verification requested'),
  step: (node) => String(node.pluginView ?? node.description ?? 'Vendor verification'),
};

export function VerificationSlotsProvider({ children }: { children: React.ReactNode }) {
  const base = useApprovalSlots();
  return (
    <ApprovalSlotContext.Provider
      value={{
        ...base,
        nodeTypes: [...base.nodeTypes, verificationNode],
      }}
    >
      {children}
    </ApprovalSlotContext.Provider>
  );
}
```

- Remplacez `activity` par `timelineRow({ document, event, last, view, node })` pour contrôler entièrement le ton, les badges ou les actions administrateur de la chronologie ; implémentez `returnReason(node)` pour afficher la raison du renvoi d'une demande par une étape.
- Les étapes déclarant `envUsers` doivent également implémenter `people(config)` afin que la liste des nœuds et les contrôles d'intervenants manquants reconnaissent leurs conditions.
- Outre `nodeTypes`, `ApprovalSlotContext` prend en charge `documentBanners`, `documentBadges`, `confirmations`, `adminQueues` et `deleteDialog`.

## Démarrer ou interrompre des documents par programmation

Du code serveur de confiance peut démarrer ou interrompre des demandes et supprimer des brouillons créés par un plugin via le `kernel` de `approvalEngineToken` (authentifiez et autorisez d'abord l'appelant, et fournissez un `requestId` idempotent stable ainsi qu'une `source` d'affichage sûre) :

```ts
const { kernel } = app.container.resolve(approvalEngineToken);

const { documentId } = await kernel.startDocument({
  key: 'equipment',
  applicantId,
  requestId,
  submit: false,
  values: { item: 'Laptop' },
  source: 'Procurement',
});

await kernel.terminateDocument({
  documentId,
  requestId: stopId,
  reason: 'Order canceled',
  source: 'Procurement',
});
```

- Passez `submit: true` pour soumettre immédiatement. `skipEnabled`, `skipInitiator`, `skipDraft` et `trustedValues` sont des indicateurs strictement côté serveur (jamais définissables par des clients HTTP) ; passez `versionId` et `revision` pour vous prémunir contre des définitions obsolètes, et `onCreated(db, documentId)` pour persister les liens de plugin dans la même transaction.
- Supprimez les brouillons de plugin avec `kernel.deleteDraft({ documentId, source, onDelete })` afin de nettoyer atomiquement les enregistrements du plugin avant le commit.

### Protection de suppression et écouteurs terminaux

Pour empêcher la suppression de validations référencées ou réagir aux états terminaux, enregistrez `registry.beforeDeleteFlow.add(async (db, key) => ...)` et `registry.onDocumentEnd.add(async ({ documentId, actorId, status }) => ...)` sur `approvalExtensionsToken` (veillez à l'idempotence des gestionnaires `onDocumentEnd`).
