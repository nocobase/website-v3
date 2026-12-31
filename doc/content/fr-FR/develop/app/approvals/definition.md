---
title: Définition
metaDescription: "Structure de définition de validation : arborescence, fichiers JSON principaux, règles de données et de permissions, nœuds de flux, expressions de branche, affectation par département et format des tests."
---

Chaque validation se présente sous la forme d'un ensemble de fichiers texte dans `approvals/<key>/` au sein du dépôt de l'application, où le nom du répertoire correspond à sa clé. Après modification des fichiers, exécutez `pnpm nocobase approvals check` pour valider chaque fichier avec numéros de ligne et pointeurs JSON ; considérez la sortie de ce contrôle comme faisant autorité.

## Structure du paquet et fichiers principaux

Dans le dépôt de l'application, chaque validation réside sous `approvals/<key>/`, où le nom du répertoire constitue sa clé unique. Lors de la revue d'une pull request ou de l'inspection de la vue **Code** en lecture seule du concepteur Pro, appuyez-vous sur cette correspondance pour identifier l'impact d'une modification :

| Fichier ou répertoire | Fonctionnalité ou onglet correspondant du concepteur | Points à contrôler lors de la revue |
| --- | --- | --- |
| `approval.json` | Informations générales (nom, icône, catégorie, modèle de titre, champs de résumé, ordre par défaut du formulaire) | Les champs utilisés dans le modèle de titre doivent être visibles à chaque étape |
| `model.json` | Champs du formulaire (types de champs, options, validation, relations, pièces jointes) | Les nouveaux champs sont en lecture seule par défaut aux étapes ultérieures ; vérifiez les champs confidentiels |
| `flow.json` | Canevas du flux (nœuds, branches, règles d'intervenants, modes de validation, actions autorisées) | Vérifiez les bornes de branchement, les règles d'intervenants et qu'aucune `key` de nœud n'a changé par erreur |
| `permissions.json` | Onglet **Fields** d'un nœud (masqué, lecture seule, modifiable, obligatoire par étape) | Vérifiez que les champs confidentiels sont masqués aux étapes restreintes et sur les nœuds de copie |
| `locales/<lang>.json` | Libellés localisés (noms, titres de champs, options, noms d'étapes) | Assurez-vous que les clés de la langue par défaut sont complètes ; conservez les clés existantes lors du renommage de nœuds |
| `env.json` | Utilisateurs nommément désignés (comptes de développement et de test uniquement) | Vérifiez qu'aucun utilisateur de production n'a été commité dans le dépôt |
| `hooks/` | Événements (`hooks/<moment>.ts`) | Vérifier les tables métier lues ou écrites, les moments de déclenchement et la synchronisation externe |
| `tests/` | Cas de test automatisés et jeux de données | Vérifiez que les règles métier clés et les limites de permissions sont couvertes |
| `notifications.json` | Onglet **Notifications** Pro (surcharges au niveau de la validation) | Pro uniquement ; vérifiez destinataires, canaux et visibilité des champs |
| `steps/` | Onglet **Interface** d'un nœud Pro (pages de formulaire personnalisées) | Pro uniquement ; vérifiez qu'aucun champ obligatoire n'a été omis |

L'édition Community couvre les fichiers de définition principaux et les événements de base (base principale et appels serveur synchrones). L'enregistrement du plugin Pro (`@nocobase/app-plugin-approvals-pro`) ajoute les surcharges de notification par validation (`notifications.json`), les pages de formulaire personnalisées (`steps/`), la réécriture en base externe et les événements asynchrones, ainsi que des options de flux avancées comme le vote, le transfert, l'ajout de signataires, la déduplication et la réaffectation à un administrateur en cas de poste vacant. Les paquets utilisant ces extensions Pro nécessitent le plugin Pro pour être validés et importés.

```text
approvals/
  expense-claim/
    approval.json        Nom, icône, catégorie, titre de demande et champs de résumé
    model.json           Champs du formulaire de demande
    flow.json            Nœuds, branches, intervenants et actions autorisées
    permissions.json     Permissions des champs par étape
    locales/<lang>.json  Textes localisés
    env.json             Utilisateurs spécifiques (comptes de développement et de test uniquement)
    hooks/<moment>.ts    Facultatif : événements
    lib/*.ts             Facultatif : fonctions utilitaires pures partagées entre hooks et pages
    tests/               Facultatif : cas de test automatisés et jeux de données
    notifications.json   Facultatif, Pro : surcharges de notifications au niveau de la validation
    steps/<node>.tsx     Facultatif, Pro : pages de formulaire personnalisées
```

Lorsque `@nocobase/app-plugin-approvals-pro` est enregistré, les paquets de validation peuvent en plus utiliser `notifications.json`, `steps/`, ainsi que des réglages comme `mode: "vote"`, `settings.dedupe`, `onEmpty: "admin"`, `actions.transfer`, `actions.addSigner` et `notifications` au niveau des nœuds. Si l'application cible n'active pas Pro, supprimez entièrement ces fichiers et ces clés (même lorsqu'elles valent `false`) afin que la validation et l'importation réussissent.

- **`approval.json`** : déclare `name` (obligatoire), `icon` (nom d'icône Lucide), `category`, `title` (les champs référencés avec `{{field}}` doivent être visibles à l'initiation, à la resoumission et à chaque étape `approve`, `handle` et `cc` ; `{{applicant.nickname}}` est l'unique variable demandeur prise en charge), `summary` (trois au maximum recommandés), `refKey` facultatif (par exemple `"purchases:{{orderNo}}"`) et `startFormOrder`.
- **`model.json`** : déclare un tableau ordonné `fields` (`name`, `type`, plus `interface`, `ui` et `validation` facultatifs) :
  - Les valeurs par défaut prennent en charge `{{today}}`, `{{now}}` et `{{actor.id}}` (pour un `belongsTo` ciblant `users`).
  - La validation prend en charge `minimum` / `maximum`, `minLength` / `maxLength` / `pattern`, `minItems` / `maxItems` et `nullable: false` (obligatoire même lors de l'enregistrement d'un brouillon).
  - La sélection unique utilise `type: "enum"`, la sélection multiple utilise `type: "json"` avec `interface: "multiSelect"` ; les relations prennent en charge `belongsTo` (instantané), `hasOne` et les sous-tables ; les pièces jointes utilisent `belongsTo` / `hasMany` ciblant `files`.
- **`permissions.json`** : définit chaque champ de premier niveau par colonne (`start`, `resubmit` et chaque clé de nœud `approve`, `handle` et `cc`) sur `hide` (par défaut), `read`, `edit` ou `req` (`cc` n'accepte que `hide` / `read`). Tenez les colonnes à jour lors de l'ajout ou du renommage de nœuds.
- **`locales/<lang>.json`** : stocke des traductions clé-valeur à plat par langue, en commençant par la langue par défaut de l'application (`en-US` par défaut) ; toute clé de la langue par défaut référencée dans `flow.json` et manquante échoue avec `LOCALE_KEY_MISSING`.
- **`env.json`** : stocke les identifiants de développement/test pour les entrées `{ "type": "env" }` (`start.users` et `nodes.<key>.users`) et n'affecte pas le hash de la définition ; les identifiants non reconnus à l'importation sont consignés sous `unknownUsers`.

### Surcharges de notifications au niveau du paquet

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

À l'intérieur d'un paquet de validation, surchargez les paramètres par défaut de l'application au niveau de la validation via `notifications.json` (`events`) ou par nœud via `notifications` dans `flow.json` (les surcharges de nœud prévalent sur celles de la validation). Conservez les clés de traduction existantes lors du renommage ou du déplacement de nœuds afin que les surcharges restent rattachées ; nécessite `@nocobase/app-plugin-approvals-pro`.

## Règles de données, de permissions et d'environnement

### Stockage séparé et instantanés métier

Les demandes de validation stockent leurs propres données séparément : vous n'avez donc pas besoin de créer d'abord une table métier. Lorsqu'un champ référence un enregistrement métier (tel qu'un client ou un bon de commande existant), la soumission de la demande enregistre un instantané de cet enregistrement à cet instant ; toute modification ultérieure de l'enregistrement métier n'altère ni les demandes soumises ni les demandes terminées.

Les champs de pièces jointes nécessitent que le [stockage de fichiers](../server/file-storage.md) soit activé avec un disque de stockage par défaut.

### Permissions des champs appliquées côté serveur

La visibilité et la modifiabilité des champs à chaque étape sont appliquées côté serveur, et pas seulement masquées dans le navigateur :

- **Cohérence entre formulaires et API** : les champs masqués ne sont jamais envoyés au client pour cette étape, et les champs en lecture seule ne peuvent pas être modifiés par requête.
- **Cohérence dans les titres et résumés** : les champs référencés dans le modèle de titre de la demande doivent être visibles à l'initiation, à la resoumission et à chaque étape d'approbation, de traitement et de copie. Les champs masqués à une étape n'apparaissent jamais sur la carte de résumé de cette étape.
- **Cohérence dans les notifications** : lorsque des modèles de notification référencent des champs du formulaire, les champs masqués au destinataire sont omis du message.

### Isolation des flux et des intervenants par environnement

Les définitions de flux de validation circulent entre développement, préproduction et production via le code ou des paquets exportés, tandis que les intervenants réels sont gérés dans chaque environnement :

- **Privilégiez les rôles** : lorsqu'un membre d'équipe arrive ou change de poste, mettez à jour les membres du rôle sans modifier ni redéployer le flux.
- **Évitez les vrais utilisateurs dans Git** : `env.json` dans le dépôt ne doit contenir que des comptes de développement et de test. Les livraisons n'écrasent jamais les intervenants déjà choisis en ligne ; elles ne comblent que les étapes encore vides.
- **Limite des affectations par département ou supérieur** : les contrôles hors ligne et les builds du dépôt ne chargent pas le plugin départements, et les identifiants de département diffèrent d'un environnement à l'autre. Gérez les validations qui affectent par département ou supérieur dans le concepteur Pro de l'environnement cible plutôt que de les compiler avec le dépôt.

## Nœuds de flux, expressions de branche et affectation par département

`flow.json` déclare `start` (`allUsers`, `initiators`, `draft`), les `settings` globaux (`withdraw`, `onApplicant`, `onEmpty` et `dedupe` sur Pro) et un arbre ordonné `nodes` :

```json
{
  "start": { "allUsers": true, "draft": true },
  "settings": { "withdraw": "beforeFirstAction" },
  "nodes": [
    {
      "key": "mgr",
      "type": "approve",
      "name": "node.mgr",
      "assignee": { "type": "env" },
      "actions": { "return": ["applicant"] }
    },
    {
      "key": "big",
      "type": "branch",
      "name": "node.big",
      "branches": [
        {
          "key": "over1k",
          "name": "br.big.over1k",
          "when": "values.amount > 1000",
          "nodes": [
            {
              "key": "fin",
              "type": "approve",
              "name": "node.fin",
              "assignee": { "type": "env" },
              "actions": { "return": ["applicant", "previous"] }
            }
          ]
        },
        { "key": "other", "name": "br.big.other", "else": true, "nodes": [] }
      ]
    },
    { "key": "cc", "type": "cc", "name": "node.cc", "to": [{ "type": "env" }] }
  ]
}
```

- **Nœuds et modes** : `key` doit être unique dans tout l'arbre, commencer par une lettre minuscule et rester stable. Les types de nœuds intégrés sont `approve`, `handle`, `branch` et `cc` ; `approve` et `handle` prennent en charge `mode: "any"` (par défaut), `"all"` (ajoutez `sequential: true` pour une validation séquentielle) et `"vote"` sur Pro (`passCount` / `passPercentage`).
- **Réglages des actions** : `actions` sur un nœud accepte `approveNeedsComment`, `reject`, `rejectNeedsComment`, `doneNeedsComment`, `return` (`applicant` / `previous` / nœuds déjà traversés), `transfer` et `addSigner` (`next` / `back`) sur Pro, ainsi que les actions personnalisées sous `extensions`.
- **Branches conditionnelles** : chaque branche comporte une expression `when` ou `else: true` (exactement une branche `else`, placée en dernier). Les expressions prennent en charge `values.<field>`, `applicant.<field>`, `steps.<key>.outcome`, les comparaisons, `and`/`or`/`not`, `in [...]` et l'arithmétique sans appel de fonction ; toute erreur d'évaluation vaut `false`.
- **Formats d'intervenants** : `{ "type": "role", "params": { "roles": ["finance"] } }`, `{ "type": "env" }` ou `{ "type": "users", "params": { "userIds": ["12"] } }` (`cc` accepte aussi `{ "type": "applicant" }` ; Pro ajoute `envScope` et les champs utilisateur du formulaire).

Lorsque le plugin départements est activé, les applications en cours d'exécution et `approvals check` sans `--offline` prennent en charge les intervenants basés sur l'organigramme (`check --offline`, `approvals test`, `approvals build` et `pnpm build` ne chargent pas le plugin départements, de sorte que les paquets utilisant une affectation par département ne passent pas la validation hors ligne/build ; documenté ci-dessous pour la revue des définitions exportées) :

| `type` | `params` | Résout vers |
| --- | --- | --- |
| `department.leaders` | `{ "from": "subject", "up": 0, "onVacant": "ascend" }` | Responsable du département principal du demandeur (ou `up` niveaux au-dessus) ; `onVacant` : `ascend` / `stop` |
| `department.leaders` | `{ "departmentIds": ["<ID dép.>"] }` | Responsable de départements spécifiques |
| `department.members` | `{ "from": "subject", "up": 0, "includeDescendants": true }` | Membres du département principal du demandeur (incluant facultativement les sous-départements) |
| `department.members` | `{ "departmentIds": ["<ID dép.>"] , "includeDescendants": true }` | Membres de départements spécifiques (incluant facultativement les sous-départements) |
| `department.subjectSuperiors` | `{ "level": 1, "type": "department" }` | Supérieur de niveau N du demandeur ; `type: "direct"` privilégie les supérieurs directs (plugin départements Enterprise) |

`department.subjectLeaders` n'est conservé que pour les définitions héritées ; utilisez `department.leaders` dans les nouveaux flux.

## Format des tests automatisés

Chaque fois qu'un Agent local ou en ligne crée ou met à jour une validation, il traduit les règles métier en cas de test automatisés et les exécute :

- **Exécution isolée** : les tests s'exécutent sur une base SQLite temporaire sans toucher aux données réelles de l'application, et les appels aux services externes utilisent des jeux de simulation au lieu de contacter les systèmes réels.
- **Ce qu'il faut vérifier** : vous n'avez pas besoin de lire directement les fichiers de test. Confirmez que chaque règle essentielle dispose d'un cas réussi couvrant les seuils de branchement (en dessous, égal, au-dessus), les intervenants par étape, les permissions de champs masqués et modifiables, les copies et notifications, ainsi que les écritures de données métier dans les cas remplis comme non remplis.

Chaque fichier `tests/*.test.json` s'exécute dans une base SQLite temporaire isolée. `tests/fixtures/people.json` définit les acteurs de test, les rôles et les surcharges `env` ; `tests/fixtures/documents.json` conserve des jeux de données de formulaire réutilisables :

```json
{
  "title": "A claim over $1,000 goes to finance",
  "steps": [
    { "action": "submit", "values": { "title": "Conference trip", "expenseType": "travel", "amount": 1850, "expenseDate": "2026-12-18" } },
    { "action": "approve", "as": "mike" },
    { "expect": "pendingExactly", "tasks": { "fin": ["fiona"] } }
  ]
}
```

- **Actions (`action`, avec `as` fixé au demandeur par défaut)** : `submit`, `save`, `resubmit`, `withdraw`, `cancel`, `terminate`, `approve`, `reject`, `complete`, `return` (`target` : `applicant` ou clé de nœud), `markRead`, `executeAction` (actions personnalisées) et `resumeNode` (nœuds personnalisés) ; Pro ajoute `transfer`, `assign`, `addSigners` et `opine`. Ajoutez `expectError` (par exemple `{ "reason": "FIELD_NOT_WRITABLE", "field": "amount" }`) pour vérifier les échecs attendus.
- **Assertions (`expect`)** : `path` (`startable`/`nodes`/`assignees`), `pendingExactly`, `document` (`status`/`title`/`refKey`/`data`/`revision`), `visible`, `copies`, `notices`, `calls`, `writes` et `precheck`.
