---
title: Événements
metaDescription: "Moments de déclenchement et limites des événements de validation, écriture d'événements métier, réécriture en base externe et enregistrement des fonctions serveur."
---

Par défaut, les validations ne lisent et n'écrivent que leurs propres demandes. Pour valider des règles métier avant soumission, mettre à jour des tables métier après approbation ou synchroniser des systèmes externes, définissez des événements (`hooks/<moment>.ts`) dans le paquet de validation.

> [!NOTE]
> L'édition Community prend en charge l'écriture et l'exécution d'événements de base accédant aux tables de la base principale ou appelant des fonctions serveur synchrones, et affiche une vue Événements en lecture seule dans Flow design. Pro ajoute la génération par l'Agent en ligne, la réécriture en base externe et les appels externes asynchrones.

## Moments de déclenchement et limites de capacité

Les hooks s'attachent à des moments clés du cycle de vie d'une validation et se répartissent en deux types — les hooks d'**interception** (valident ou calculent avant l'enregistrement ; tout échec bloque l'action et affiche une erreur) et les hooks **post** (lisent ou écrivent dans des tables métier ou déclenchent des appels externes après l'enregistrement) :

| Moment | Type | Quand il s'exécute |
| --- | --- | --- |
| Avant soumission / resoumission | Interception | Valider des règles métier ou calculer des champs non modifiables pour cette étape |
| Après soumission / resoumission | Post | Exécuter des écritures métier après l'enregistrement de la demande (par exemple réserver un budget) |
| Après entrée dans un nœud | Post | Lorsqu'un nœud d'approbation, de traitement ou de copie est atteint et que les tâches ou copies sont créées |
| Avant traitement d'une tâche | Interception | Valider ou calculer avant l'enregistrement de l'action d'un intervenant |
| Après traitement d'une tâche | Post | Après la fin d'une action sur tâche (y compris approbation automatique, transfert, ajout de signataire ou assignation) |
| Après sortie d'un nœud | Post | Lorsqu'un nœud se termine ou est interrompu par renvoi, rejet, retrait ou interruption |
| Après fin de la demande | Post | Lorsqu'une demande se termine comme approuvée, rejetée, annulée ou interrompue |

Les hooks opèrent dans des limites strictes :

- **Ne peuvent pas modifier le routage** : les hooks ne peuvent modifier ni le routage du flux, ni les intervenants, ni le statut de la demande. Les nœuds de branche conditionnelle et de sous-flux n'ont pas de hooks. Un nœud de validation parallèle exécute ses propres `node.<key>.afterEnter` (avant le `afterEnter` des branches, y compris lorsqu'aucune branche ne participe) et `node.<key>.afterLeave` (`ctx.outcome` : `approved`, `rejected`, `returned`, `skipped` ou `cancelled`), tout en rejetant `beforeAct` et `afterAct` (chaque nœud d'approbation de branche conserve les quatre hooks d'étape).
- **Cohérence transactionnelle** : les hooks sur la base principale s'exécutent dans la transaction base de données de l'action de validation et partagent un budget de délai de 3 secondes pour l'ensemble des hooks synchrones d'une même action. Tout échec ou expiration annule (rollback) l'intégralité de l'action.
- **Frontière de sécurité** : les hooks s'exécutent dans un bac à sable serveur sans accès au système de fichiers ni accès réseau arbitraire, mais disposent de privilèges base de données de niveau système sur les tables hors validations (les écritures en masse sont plafonnées à 200 lignes). L'écriture ou l'importation de code de hook requiert la permission à haut risque **Edit approval code** (`approvalFlows.flows/code`) : réservez-la strictement aux administrateurs système.

### Effet du retrait et de l'annulation sur les données métier

Lorsque vous demandez à un Agent de réserver un budget ou un stock à la soumission puis de le libérer si la demande n'aboutit pas, gardez à l'esprit la différence entre **Withdraw** (retirer) et **Cancel request** (annuler la demande) :

- **Withdraw (Retirer)** : le demandeur récupère la demande pour la réviser. La demande n'est pas terminée, donc le hook « après fin de la demande » ne s'exécute pas. La resoumission déclenche à nouveau les hooks avant/après soumission : rappelez donc à l'Agent de ne pas réserver le quota deux fois.
- **Cancel request (Annuler la demande)** : le demandeur abandonne définitivement la demande. Cela met fin à la demande et exécute une fois le hook « après fin de la demande » afin de libérer les quotas réservés (il en va de même en cas de rejet ou d'interruption par un administrateur).

## Écrire des événements et lire ou écrire des données métier

Les hooks de validation s'exécutent dans un bac à sable serveur restreint sans accès au système de fichiers ni au réseau. Lisez ou écrivez directement dans les tables de la base principale via `ctx.db.repository(...)`, réécrivez vers des bases externes via `outbox` sur Pro, ou enregistrez des fonctions serveur dans l'application pour les appeler via `ctx.fn` ou `ctx.enqueue`.

Placez chaque hook dans `approvals/<key>/hooks/<moment>.ts` et exportez par défaut `defineHook(...)` depuis `@nocobase/app-plugin-approvals/hooks`. Les hooks s'exécutent dans la transaction base de données de l'action de validation en cours et annulent (rollback) toute l'action en cas d'échec.

```ts
// approvals/expense-claim/hooks/afterEnd.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'record-claim',
  title: 'hook.claim.title',
  description: 'hook.claim.description',
  kind: 'write',
  when: { outcome: ['approved'] },
  async run(ctx) {
    await ctx.db.repository('expenseRecords').createOne({
      values: {
        documentId: ctx.document.id,
        applicantId: ctx.document.applicant.id,
        title: ctx.values.title,
        amount: ctx.values.amount,
        spentOn: ctx.values.expenseDate,
      },
    });
  },
});
```

- **Métadonnées et types** : conservez un `id` unique et stable ; `title` et `description` sont des clés de traduction ; `kind` vaut `validate`, `compute`, `write`, `function` ou `custom`. Les types tels que `Values` sont générés à partir de `model.json` et `flow.json` ; placez les fonctions utilitaires pures partagées dans `lib/*.ts`.
- **Moments** : les hooks d'interception sont `beforeStart` et `node.<key>.beforeAct` (peuvent appeler `ctx.reject({ field, message })` ou calculer des champs non modifiables) ; les hooks post sont `afterStart`, `node.<key>.afterEnter`, `node.<key>.afterAct`, `node.<key>.afterLeave` et `afterEnd`. Filtrez `afterLeave`/`afterEnd` par `outcome`, et `beforeAct`/`afterAct` par `action`.
- **Noms d'issue du retrait vs annulation** : cliquer sur **Withdraw** exécute `afterLeave` du nœud en cours avec `outcome: 'cancelled'` sans exécuter `afterEnd`, et la resoumission relance `beforeStart`/`afterStart` ; cliquer sur **Cancel request** met fin à la demande et exécute `afterEnd` une fois avec `outcome: 'withdrawn'`.
- **Accès base de données** : `ctx.db.repository(<table>)` prend en charge `findOne`, `findMany`, `count` et `exists` ; les hooks post prennent en plus en charge `createOne`, `updateMany`, `upsertOne`, `deleteMany` (y compris les opérations atomiques `{ increment }` / `{ decrement }`) et `ctx.writeBack(...)`. Les écritures en masse exigent un filtre et échouent au-delà de 200 lignes correspondantes ; les tables de validation sont interdites d'accès ; privilégiez des noms de tables statiques afin que la boîte d'activation Pro n'affiche pas `*`. Sur Pro, inspectez les connexions, tables et champs disponibles via `nocobase-app approvals data options --json`.

## Réécriture en base de données externe et appels externes

Lors d'une écriture dans des bases de données externes ou d'un appel à des systèmes externes (via des fonctions serveur enregistrées par un développeur), précisez à l'Agent le comportement attendu en cas d'échec :

| Besoin métier | Mécanisme | Comportement en cas d'échec externe | Édition |
| --- | --- | --- | --- |
| Lire ou écrire dans les tables de la base applicative principale | Accès repository transactionnel | Annulé (rollback) avec l'action de validation | Community |
| Le service externe doit réussir avant que la validation ne poursuive | Fonction serveur synchrone | Bloque et annule l'action de validation ; l'acteur voit une erreur | Community |
| Écrire dans une base externe, ou le message ne doit pas être perdu | Réécriture externe / file asynchrone | La validation aboutit ; 3 relances automatiques, puis affiche « External sync failed » dans l'activité afin qu'un administrateur clique sur **Retry external sync** après rétablissement | Pro |
| Notification externe au mieux pouvant être perdue | Appel asynchrone facultatif | La validation aboutit ; une seule tentative et journalisation de l'échec sans bouton de relance | Pro |

Avant d'activer une version qui utilise des hooks, contrôlez les connexions, tables et opérations ajoutées ou supprimées dans la boîte de confirmation Pro (ou dans le résumé de diff de l'Agent local). Si une entrée affiche `*` (nom de table dynamique), faites inspecter le code du hook par un développeur ; les [journaux d'audit](../server/audit-logs.md) consignent les écritures réellement effectuées à l'exécution.

- **Réécriture en base externe (Pro)** : les hooks post peuvent écrire dans des sources de données externes après commit via `ctx.db.connection(...).outbox(...)`. Avant d'activer, vérifiez : (1) chaque base cible dispose de `approvalHookReceipts` créée et enregistrée (clé primaire chaîne `id` ≥ 64 caractères, entier `affectedRows`) ; (2) le compte DB applicatif dispose des droits CRUD sur la table d'accusés, de privilèges minimaux sur les tables métier cibles et passe un test de rollback atomique ; (3) le service de concurrence (backend de verrous partagé), les tâches en arrière-plan et le transport d'audit fonctionnent correctement. Chaque écriture est relancée jusqu'à 3 fois (délais de 1 s puis 2 s) ; les accusés confirmés de plus de 30 jours sont purgés par lots de 100 au maximum. Pour déclarer les connexions et conserver leurs fichiers associés, voir [Fichiers des connexions externes](definition.md#fichiers-des-connexions-externes).
- **Appeler des fonctions enregistrées depuis les hooks** : utilisez `ctx.fn(...)` pour les appels synchrones (Community/Pro ; échec ou expiration annule l'action avec `HOOK_FAILED`, non supprimable par `try/catch`) et `ctx.enqueue(...)` pour la livraison asynchrone post-commit (Pro, hooks post uniquement, arguments JSON simples sans secrets ; 3 relances automatiques, puis un administrateur clique sur **Retry external sync** ou exécute `nocobase-app approvals documents retry-external-sync <ID demande> <retryId>` ; `{ optional: true }` fait une seule tentative sans bouton de relance). Les hooks d'interception ne peuvent appeler que des fonctions `readOnly: true`.
- **Délais d'expiration et jeux de simulation de test** : tous les hooks synchrones d'une même action (y compris `ctx.fn`) partagent un budget de **3 secondes** ; les lectures en base externe ont une limite de 1 seconde (Pro) ; `ctx.enqueue` s'exécute hors de ce budget. `pnpm nocobase approvals test` simule les fonctions serveur via `tests/fixtures/functions.json` (par ex. `{ "finance.reserveBudget": { "result": null } }` ou `{ "error": "Unavailable" }`) et vérifie les appels et écritures via `calls` et `writes`.

```ts
// approvals/expense-claim/hooks/afterEnd.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'settle-claim',
  title: 'hook.settle.title',
  description: 'hook.settle.description',
  kind: 'function',
  when: { outcome: ['approved'] },
  async run(ctx) {
    const claim = { documentId: ctx.document.id, amount: Number(ctx.values.amount) };
    await ctx.fn('finance.reserveBudget', claim);
    await ctx.enqueue('finance.recordClaim', claim); // Pro
    await ctx.enqueue('chat.announce', { text: `${ctx.values.title}: approved` }, { optional: true }); // Pro
  },
});
```

## Enregistrer des fonctions serveur pour les événements

Définissez des fonctions avec `defineApprovalFunction` et enregistrez-les dans `approvalFunctionsToken` au sein de `ServiceProvider.register()` :

- Utilisez une clé globalement unique `<namespace>.<name>` ; déclarez `args` et `result` avec Zod pour la validation à l'exécution et la génération des types des hooks à la compilation.
- Définissez `delivery` sur `'sync'` (par défaut, pour `ctx.fn`), `'async'` (Pro, pour `ctx.enqueue` dans les hooks post) ou `'both'` (distingué via `context.delivery`).
- Les hooks d'interception ne peuvent appeler que des fonctions `readOnly: true`. Les fonctions qui écrivent des données définissent `readOnly: false` et reçoivent `transaction` dans l'argument de contexte afin de rejoindre la transaction de validation.
- Enregistrez toujours dans **`register()`**, jamais dans `boot()` : les contrôles de build ne parcourent que `register()`, si bien qu'un enregistrement dans `boot()` échoue avec `HOOKS_UNKNOWN_FUNCTION`.

```ts
// server/providers/expense-policy.ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const limits: Record<string, number> = { travel: 5000, meals: 2000, office: 1000 };

const limitFor = defineApprovalFunction({
  name: 'expense.limitFor',
  title: 'Expense limit',
  readOnly: true,
  args: z.object({ expenseType: z.string() }),
  result: z.object({ limit: z.number() }),
  run: (_context, { expenseType }) => ({ limit: limits[expenseType] ?? 0 }),
});

export default class ExpensePolicyProvider extends ServiceProvider<Application> {
  readonly name = 'app/expense-policy';

  override register(): void {
    this.app.container.resolve(approvalFunctionsToken).register(limitFor);
  }
}
```

Ajoutez le provider dans `server/providers/index.ts` afin que les hooks puissent appeler `await ctx.fn('expense.limitFor', { expenseType })`. Recompilez l'application à chaque modification de signature de fonction.

### Services externes et idempotence

Transmettez `idempotencyKey` et `signal` depuis le contexte de fonction lors d'appels vers des services HTTP externes :

```ts
// server/providers/finance-service.ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const claimSchema = z.object({ documentId: z.string(), amount: z.number() });

async function post(path: string, body: unknown, key: string, signal: AbortSignal): Promise<null> {
  const res = await fetch(new URL(path, process.env.FINANCE_URL), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw Object.assign(new Error('Service refused'), { status: res.status });
  return null;
}

export default class FinanceServiceProvider extends ServiceProvider<Application> {
  readonly name = 'app/finance-service';

  override register(): void {
    const functions = this.app.container.resolve(approvalFunctionsToken);
    functions.register(
      defineApprovalFunction({
        name: 'finance.reserveBudget',
        title: 'Reserve budget',
        readOnly: false,
        timeoutMs: 1500,
        args: claimSchema,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) => post('/reservations', args, idempotencyKey, signal),
      }),
    );
    functions.register(
      defineApprovalFunction({
        name: 'finance.recordClaim',
        title: 'Record claim',
        delivery: 'async',
        readOnly: false,
        args: claimSchema,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) =>
          post('/claims', args, idempotencyKey, AbortSignal.any([signal, AbortSignal.timeout(20_000)])),
      }),
    );
  }
}
```

- **Délais d'expiration et annulation** : `timeoutMs` accepte de 1 à 3 000 ms ; propagez toujours `signal`. Les fonctions `delivery: 'async'` s'exécutent après le commit sans `db`, `transaction`, `setRefKey` ni `afterCommit` (récupérez une nouvelle connexion base de données depuis le conteneur si nécessaire), et doivent combiner `AbortSignal.timeout(...)` dans une limite de 5 minutes pour les endpoints lents.
- **Idempotence** : propagez `idempotencyKey` pour que le service distant déduplique au sein de la même transaction. Plusieurs appels `ctx.fn` dans un même hook partagent la même clé : incluez un index de ligne dans une boucle et ajoutez une clé métier pour les relances de `afterStart`.
- **Journaux d'erreur** : attachez `status` aux erreurs levées afin que les journaux d'échec consignent le code de statut HTTP sans journaliser le corps des réponses. Sur Community, `ctx.fn` prend en charge `afterCommit(...)` pour les traitements au mieux après commit, mais ne relance jamais et ne doit pas être utilisé pour des messages qui ne doivent pas être perdus.
