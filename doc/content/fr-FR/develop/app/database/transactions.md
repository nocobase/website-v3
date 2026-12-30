---
title: Transactions
metaDescription: "Définir des périmètres transactionnels dans NocoBase 3, utiliser des points de sauvegarde imbriqués et les callbacks afterCommit/afterRollback, gérer les conflits 409 de contrainte d'unicité et de verrouillage optimiste, et répartir les responsabilités entre transactions, reçus d'idempotence, verrous de concurrence et verrous de migration."
---

Les transactions garantissent qu'un ensemble d'opérations effectuées sur une même connexion de base de données est validé ou annulé d'un seul bloc. Face aux modifications concurrentes ou aux nouvelles tentatives après expiration côté client, les transactions seules ne suffisent pas : combinez-les avec les contraintes d'unicité de la base, les contrôles de version par verrouillage optimiste et les reçus d'idempotence afin de préserver la cohérence des données.

## Utiliser la connexion transactionnelle

Regroupez dans une même transaction les lectures et écritures qui doivent réussir ou échouer ensemble, et assurez-vous que chaque opération à l'intérieur du callback utilise la connexion transactionnelle `tx` transmise :

```ts
await db.transaction(async (tx) => {
  const orders = tx.repository('orders').withPolicy(orderPolicy);
  const customers = tx.repository('customers').withPolicy(customerPolicy);

  const order = await orders.findOne({ filter: { id: orderId } });
  if (!order) throw new Error('Commande indisponible.');
  const customer = await customers.findOne({ filter: { id: customerId } });
  if (!customer) throw new Error('Client indisponible.');

  await orders.updateOne({
    filter: { id: orderId },
    values: { customerId, updatedAt: new Date() },
  });
});
```

- **Ne mélangez jamais les connexions externes** : appeler `db.repository()` ou `db.query()` externe dans une transaction s'exécute en dehors de cette transaction ; intercepter une erreur et retourner normalement peut alors provoquer des validations partielles.
- **Transmettez `tx` en paramètre** : lorsque vous découpez un service en plusieurs méthodes utilitaires collaborantes, passez `tx` en argument. Ne le stockez jamais dans un champ d'instance singleton et ne le transmettez jamais à une tâche en arrière-plan pour le réutiliser après la fin de la transaction.
- **Les transactions imbriquées créent automatiquement des points de sauvegarde (savepoints)** : appeler `tx.transaction(...)` à l'intérieur d'une transaction crée automatiquement un point de sauvegarde ; lever une erreur dans le callback interne n'annule que ce point de sauvegarde, permettant à la transaction externe d'attraper l'erreur et de valider malgré tout le reste des changements.
- **Connexions nommées et limites inter-connexions** : utilisez `db.connection('analytics').transaction(...)` pour les connexions nommées. Plusieurs connexions de base de données ne forment **pas** une transaction distribuée ; consultez [Connecter des bases de données externes](external-databases.md).
- **Isoler le cache lors de changements de schéma** : uniquement lorsqu'une transaction modifie un schéma de table ou des métadonnées, passez `{ collectionCache: 'isolated' }` afin d'éviter que des métadonnées non validées ne polluent le cache partagé.

## Callbacks de validation et d'annulation

Lorsque vous devez invalider des caches ou notifier des systèmes en aval après la validation d'une transaction, ou nettoyer des ressources temporaires en cas d'annulation, enregistrez `afterCommit()` et `afterRollback()` sur la connexion transactionnelle :

```ts
await db.transaction(async (tx) => {
  await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'paid' },
  });

  tx.afterCommit(async () => {
    // La transaction la plus externe est validée et tx est fermée ; ne réutilisez jamais tx ici
    await invalidateOrderCache(orderId);
  });
});
```

- **`tx.afterCommit(callback)`** : s'exécute uniquement après la validation de la transaction la plus externe. Les callbacks enregistrés dans un point de sauvegarde imbriqué sont validés avec la transaction externe et écartés si ce point de sauvegarde est annulé. La transaction externe `transaction()` attend la fin de tous les callbacks `afterCommit` avant de se résoudre. Une erreur levée dans un callback n'annule pas les données déjà validées ; si vous devez réécrire en base dans le callback, ouvrez une nouvelle transaction via le `db` externe.
- **`tx.afterRollback(callback)`** : reçoit l'objet d'erreur et s'exécute lorsque sa transaction ou son point de sauvegarde est annulé (y compris lors d'un échec de validation) ; ignoré s'il est appelé en dehors d'une transaction.

> **Les callbacks de validation ne garantissent pas une livraison fiable**
>
> Les e-mails, les appels HTTP externes et les messages asynchrones ne sont pas annulés avec la base de données, et un arrêt brutal du processus peut empêcher l'exécution de `afterCommit`. Lorsqu'une livraison doit impérativement aboutir après la validation des données, inscrivez l'enregistrement sortant en attente en même temps que la mutation métier dans la même transaction (motif *outbox*), puis laissez des [Tâches en arrière-plan](../server/jobs.md) ou des [Machines à états](../server/state-machine.md) récupérables assurer la livraison de manière asynchrone.

## Transactions et cohérence concurrentielle

### Les transactions ne remplacent pas les contraintes métier

| Exigence | Mécanisme requis en complément des transactions |
| --- | --- |
| Clés métier uniques | Contrainte d'unicité en base + conversion en conflit `409` |
| Références pointant vers des enregistrements valides | Contraintes de clé étrangère et règles de suppression alignées sur les règles métier |
| Éviter les écrasements perdus par des écritures ultérieures | Verrouillage optimiste `ifVersion` (`VERSION_CONFLICT`) ou verrous de concurrence |
| Éviter les écritures en double lors des reprises après délai dépassé | Reçu `Idempotency-Key` sur la même connexion |
| N'autoriser la modification que des enregistrements permis | Associer `withPolicy()` sur les Repositories dans la transaction |

### Gérer les conflits de contrainte d'unicité et de verrouillage optimiste

Vérifier l'absence de doublon avant d'insérer laisse toujours une fenêtre de concurrence critique. Appuyez-vous sur les contraintes d'unicité de la base comme filet de sécurité et convertissez les violations en HTTP `409` à l'aide de `isUniqueConstraintViolation()` exporté par `@nocobase/db` :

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
      message: 'Une commande portant ce numéro existe déjà.',
    });
  }
  throw error;
}
```

`isUniqueConstraintViolation()` reconnaît automatiquement les violations de contrainte d'unicité sur toutes les bases de données officiellement prises en charge (et inspecte les chaînes `cause` imbriquées), vous évitant d'écrire à la main des vérifications de codes d'erreur propres à chaque moteur.

En cas de collision de mise à jour par verrouillage optimiste, Repository lève `VERSION_CONFLICT`, qui correspond au code HTTP `409` (`ABORTED`) ; laissez-le simplement se propager dans votre gestionnaire de route (voir [Routes](../server/routes.md)).

### Prévenir les soumissions en double avec les reçus d'idempotence

Face aux nouvelles tentatives réseau après expiration ou aux doubles soumissions accidentelles depuis l'interface, une transaction seule ne peut pas empêcher la même requête métier de s'exécuter deux fois. Les routes d'écriture Repository standard activent la protection `Idempotency-Key` par défaut. Pour les routes d'écriture personnalisées, utilisez `executeIdempotentMutation()` issu de `@nocobase/app-server/router` afin que **le reçu et l'écriture métier soient validés ou annulés de manière atomique dans la même transaction `tx`** (les échecs ne laissent aucun reçu orphelin, et les rejeux concurrents lisent automatiquement le résultat gagnant). Consultez [Routes](../server/routes.md) pour les détails complets d'intégration, le format des clés et le branchement côté formulaire client.

### Répartition des responsabilités avec les verrous de concurrence et de migration

| Mécanisme | Ce qu'il protège | Périmètre et point d'entrée |
| --- | --- | --- |
| **Transaction de base de données** | Validation et annulation atomiques de plusieurs instructions SQL sur une même connexion | `db.transaction()`, une seule connexion uniquement |
| **Contrainte d'unicité / verrouillage optimiste** | Empêche les clés métier en double et la perte de mises à jour concurrentes | Contraintes de table + `ifVersion` |
| **Reçu d'idempotence** | Empêche les reprises réseau et doubles soumissions de s'exécuter deux fois | `executeIdempotentMutation()` + `Idempotency-Key` |
| **Verrou de concurrence** | Sérialise les sections critiques telles que les synchronisations externes ou l'attribution de séquences | `@nocobase/app-plugin-concurrency`, basculable sur un backend Redis pour les déploiements multi-instances ; voir [Verrous de concurrence](../server/concurrency.md) |
| **Verrou de migration / seed** | Empêche plusieurs processus d'exécuter simultanément des migrations de schéma ou l'initialisation | `__nocobase_migration_lock` / `__nocobase_seed_lock`, avec reprise automatique des verrous expirés ; voir [Migrations de base de données](migrations.md) |

## Documentation associée

- Lectures, écritures Repository avec politiques et verrouillage optimiste (`ifVersion`) : [Lire et écrire avec Repository](repositories.md)
- Événements de changement dans la transaction et après validation : [Événements de modification de données](events.md)
- Verrous distribués pour les sections critiques hors transaction unique : [Verrous de concurrence](../server/concurrency.md)
- Mutations HTTP idempotentes (`executeIdempotentMutation`) et réponses de conflit : [Routes](../server/routes.md)
