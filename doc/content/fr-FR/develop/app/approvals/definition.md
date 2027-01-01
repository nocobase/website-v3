---
title: Définition
metaDescription: "Structure de définition de validation : arborescence, fichiers JSON principaux, règles de données et de permissions, nœuds de flux, expressions de branche, affectation par département et format des tests."
---

Chaque validation se présente sous la forme d'un ensemble de fichiers texte dans `approvals/<key>/` au sein du dépôt de l'application, où le nom du répertoire correspond à sa clé. Après modification des fichiers, exécutez `pnpm nocobase approvals check` pour valider chaque fichier avec numéros de ligne et pointeurs JSON ; considérez la sortie de ce contrôle comme faisant autorité.

## Structure du paquet et fichiers principaux

Dans le dépôt de l'application, chaque validation réside sous `approvals/<key>/`, où le nom du répertoire constitue sa clé unique. Lors de la revue d'une pull request ou de l'inspection de **View changes › All files** dans le concepteur Pro, appuyez-vous sur cette correspondance pour identifier l'impact d'une modification :

| Fichier ou répertoire | Fonctionnalité ou onglet correspondant du concepteur | Points à contrôler lors de la revue |
| --- | --- | --- |
| `approval.json` | Informations générales (nom, icône, catégorie, modèle de titre, format du numéro de document, champs de résumé, ordre par défaut du formulaire) | Les champs utilisés dans le modèle de titre doivent être visibles à chaque étape ; vérifiez le format de numérotation et la période de réinitialisation |
| `model.json` | Champs du formulaire (types de champs, options, validation, relations, pièces jointes) | Les nouveaux champs sont en lecture seule par défaut aux étapes ultérieures ; vérifiez les champs confidentiels |
| `flow.json` | Canevas du flux (nœuds, branches, règles d'intervenants, modes de validation, actions autorisées) | Vérifiez les bornes de branchement, les règles d'intervenants et qu'aucune `key` de nœud n'a changé par erreur |
| `permissions.json` | Onglet **Fields** d'un nœud (masqué, lecture seule, modifiable, obligatoire par étape) | Vérifiez que les champs confidentiels sont masqués aux étapes restreintes et sur les nœuds de copie |
| `locales/<lang>.json` | Libellés localisés (noms, titres de champs, options, noms d'étapes) | Assurez-vous que les clés de la langue par défaut sont complètes ; conservez les clés existantes lors du renommage de nœuds |
| `env.json` | Utilisateurs nommément désignés (comptes de développement et de test uniquement) | Vérifiez qu'aucun utilisateur de production n'a été commité dans le dépôt |
| `hooks/` | Événements (`hooks/<moment>.ts`) | Vérifier les tables métier lues ou écrites, les moments de déclenchement et la synchronisation externe |
| `tests/` | Cas de test automatisés et jeux de données | Vérifiez que les règles métier clés et les limites de permissions sont couvertes |
| `notifications.json` | Onglet **Notifications** Pro (surcharges au niveau de la validation) | Pro uniquement ; vérifiez destinataires, canaux et visibilité des champs |
| `steps/` | Onglet **Interface** d'un nœud Pro (pages de formulaire personnalisées) | Pro uniquement ; vérifiez qu'aucun champ obligatoire n'a été omis |
| `prints.json`, `prints/` | Réglages **Print** de Pro (modèles d'impression et fichiers Word) | Pro uniquement ; vérifiez qui peut imprimer et dans quels états, ainsi que les variables des modèles Word |
| `connections/` | Aucun onglet (notes et fichiers de types des connexions externes) | Pro uniquement ; vérifiez l'absence d'identifiants de connexion |

L'édition Community couvre les fichiers de définition principaux et les événements de base (base principale et appels serveur synchrones). L'enregistrement du plugin Pro (`@nocobase/app-plugin-approvals-pro`) ajoute les surcharges de notification par validation (`notifications.json`), les pages de formulaire personnalisées (`steps/`), les modèles d'impression (`prints.json`), les fichiers associés aux connexions externes (`connections/`), la réécriture en base externe et les événements asynchrones, ainsi que des options de flux avancées comme le vote, le transfert, l'ajout de signataires, la déduplication et la réaffectation à un administrateur en cas de poste vacant. Les paquets utilisant ces extensions Pro nécessitent le plugin Pro pour être validés et importés.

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
    prints.json          Facultatif, Pro : réglages des modèles d'impression
    prints/*.docx        Facultatif, Pro : fichiers de modèles Word
    connections/<name>/  Facultatif, Pro : fichiers associés aux connexions externes
```

Lorsque `@nocobase/app-plugin-approvals-pro` est enregistré, les paquets de validation peuvent en plus utiliser `notifications.json`, `steps/`, `prints.json`, `prints/`, `connections/`, ainsi que des réglages comme `mode: "vote"`, `settings.dedupe`, `onEmpty: "admin"`, `actions.transfer`, `actions.addSigner` et `notifications` au niveau des nœuds. Si l'application cible n'active pas Pro, supprimez entièrement ces fichiers et ces clés (même lorsqu'elles valent `false`) afin que la validation et l'importation réussissent.

- **`approval.json`** : déclare `name` (obligatoire), `icon` (nom d'icône Lucide), `category`, `title` (les champs référencés avec `{{field}}` doivent être visibles à l'initiation, à la resoumission et à chaque étape `approve`, `handle` et `cc` ; prend aussi en charge `{{applicant.nickname}}` et `{{documentNo}}`), `numbering` facultatif (format du numéro de document, jusqu'à 64 caractères, exigeant exactement un compteur séquentiel tel que `{{0000}}` combiné à `YYYY`/`YY`, `MM`, `DD` et aux séparateurs souhaités, par ex. `CG-{{YYYY-MM}}-{{0000}}` ou `CG/{{YYYY}}/{{MM}}/{{0000}}`, réinitialisé selon la plus petite unité de date dans `approvals.timeZone`), `summary` (trois au maximum recommandés ; au-delà de six, la validation du schéma échoue), `refKey` facultatif (par exemple `"purchases:{{orderNo}}"`) et `startFormOrder`.
- **`model.json`** : déclare un tableau ordonné `fields` (`name`, `type`, plus `interface`, `ui` et `validation` facultatifs) :
  - Les valeurs par défaut prennent en charge `{{today}}`, `{{now}}` et `{{actor.id}}` (pour un `belongsTo` ciblant `users`).
  - La validation prend en charge `minimum` / `maximum`, `minLength` / `maxLength` / `pattern`, `minItems` / `maxItems` et `nullable: false` (obligatoire même lors de l'enregistrement d'un brouillon).
  - La sélection unique utilise `type: "enum"`, la sélection multiple utilise `type: "json"` avec `interface: "multiSelect"` ; les relations prennent en charge `belongsTo` (instantané), `hasOne` et les sous-tables ; les pièces jointes utilisent `belongsTo` / `hasMany` ciblant `files`.
- **`permissions.json`** : définit chaque champ de premier niveau par colonne (`start`, `resubmit` et chaque clé de nœud `approve`, `handle` et `cc` ; un nœud `parallel` n'a pas de colonne propre, tandis que chaque nœud d'approbation dans ses branches possède une colonne) sur `hide` (par défaut), `read`, `edit` ou `req` (`cc` n'accepte que `hide` / `read`). Tenez les colonnes à jour lors de l'ajout ou du renommage de nœuds.
- **`locales/<lang>.json`** : stocke des traductions clé-valeur à plat par langue, en commençant par la langue par défaut de l'application (`en-US` par défaut) ; toute clé de la langue par défaut référencée dans `flow.json` et manquante échoue avec `LOCALE_KEY_MISSING`.
- **`env.json`** : stocke les intervenants et surcharges d'étapes propres à l'environnement (exclus du hash de définition) : `start.users` et `nodes.<key>.users` renseignent `{ "type": "env" }` ; `start.initiators`, `nodes.<key>.assignee` et `nodes.<key>.to` remplacent les intervenants par défaut de n'importe quelle étape dans l'environnement actif (`[]` ou `null` rétablit les valeurs par défaut ; passez `keep` pour conserver les surcharges après modification des valeurs par défaut du flux). Les identifiants non reconnus à l'importation sont consignés sous `unknownUsers`.

### Surcharges de notifications au niveau du paquet

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

À l'intérieur d'un paquet de validation, `notifications.json` prend en charge un interrupteur global `enabled` (`false` coupe toutes les notifications tout en conservant les règles enregistrées), des canaux par défaut `channels` au niveau de la validation (leur omission hérite de tous les canaux activés de l'application capables d'atteindre un utilisateur) et des surcharges par événement `events` ; les nœuds de `flow.json` peuvent aussi définir un bloc `notifications` au niveau du nœud (qui prévaut sur les surcharges de la validation). Dans chaque événement, `"default": { "title"?, "body"? }` définit le texte partagé entre canaux, avec des surcharges par canal ajoutées uniquement lorsque le texte ou l'activation diffère (`false` ou `"enabled": false` désactive tous les canaux pour cet événement). Conservez les clés de traduction existantes lors du renommage ou du déplacement de nœuds afin que les surcharges restent rattachées ; nécessite `@nocobase/app-plugin-approvals-pro`.

### Modèles d'impression

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

`prints.json` contient les modèles d'impression d'une validation, c'est-à-dire les réglages **Print** du concepteur. Les fichiers des modèles Word se placent dans `prints/`. Sans ce fichier, seul le document standard intégré est disponible.

```json
{
  "default": "expense-form",
  "templates": [
    {
      "key": "standard",
      "type": "standard",
      "sections": ["form", "attachments", "approval"]
    },
    {
      "key": "expense-form",
      "type": "word",
      "name": "Expense form",
      "statuses": ["approved"],
      "printers": [
        { "type": "initiator" },
        { "type": "roles", "roles": ["finance"] }
      ],
      "file": { "sha256": "<sha256>", "filename": "expense-form.docx" }
    }
  ]
}
```

- **`templates`** (obligatoire, 50 au maximum) : `key` commence par une minuscule et peut contenir des minuscules, des chiffres, `_` et `-` ; `type` vaut `standard` ou `word`. `name` et `enabled` sont facultatifs.
- **`default`** : `key` du modèle utilisé par le bouton **Print** ; en son absence, le document standard.
- **`record`** : indique si les impressions et téléchargements sont consignés dans l'activité de la demande ; `true` par défaut.
- **`statuses`** : états imprimables : `running`, `returned`, `approved`, `rejected`, `withdrawn`, `terminated`. En son absence, tous les états soumis le sont.
- **`printers`** : personnes autorisées à imprimer ; il suffit de correspondre à une entrée. `type` accepte `viewers`, `initiator`, `handlers`, `cc`, `admins`, `roles` ; avec `roles`, indiquez aussi les noms des rôles. En son absence, toute personne pouvant consulter la demande peut l'imprimer.
- **Document standard** (`standard`) : `heading` définit le titre ; `sections` choisit parmi `form`, `attachments`, `approval` et `comments` (les trois premiers par défaut) ; `approvalDetail` vaut `result` (résultat de chaque étape, par défaut) ou `full` (processus complet) ; `orientation` vaut `portrait` (par défaut) ou `landscape`.
- **Modèle Word** (`word`) : `file` indique le nom et le SHA-256 d'un fichier `.docx` de `prints/`, de 10 Mo au maximum. Le plugin [Impression de modèles](../../../manual/foundation/template-print.md) est requis.

Mettez `sha256` à jour lorsque vous remplacez un fichier Word, sinon l'importation échoue avec `INVALID_PACKAGE`. Dans un modèle, `{d.form.<champ>}` fournit les valeurs du formulaire et des variables comme `{d.nodes.<key du nœud>.signer}` les résultats des étapes. Si une variable désigne un champ ou une étape inexistants, la vérification signale `FIELD_UNKNOWN` ou `STEP_UNKNOWN`.

### Fichiers des connexions externes

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Lorsque des hooks utilisent une base externe, vous pouvez placer des fichiers associés, comme des notes ou des définitions de types, dans `connections/<nom>/`. Ils sont alors enregistrés et livrés avec le paquet de validation :

```text
connections/
  erp/
    README.md
    types.ts
```

- Le répertoire n'a pas de structure imposée ; seuls les fichiers `.json`, `.ts`, `.tsx`, `.css` et `.md` sont conservés.
- Ces fichiers ne sont ni compilés, ni vérifiés, ni exécutés, et ne créent aucune connexion. Les hooks ne peuvent rien en importer ; placez le code partagé dans `lib/`.
- N'y stockez aucun identifiant de connexion. Déclarez la connexion elle-même dans le fichier `config.yml` de l'application, voir [Ajouter des connexions nommées](../database/external-databases.md#ajouter-des-connexions-nommées) ; les hooks l'utilisent via `ctx.db.connection('<nom>')`.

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
- **Isolation par environnement pour les règles de département et de supérieur** : les commandes hors ligne `check`, `build` et `verify` chargent les conditions d'affectation déclarées par les plugins serveur enregistrés de l'application (y compris le plugin départements), si bien que les règles relatives (`from: "subject"`, `department.subjectSuperiors`) sont validées et livrées avec le dépôt. Désigner des départements spécifiques par identifiant (`departmentIds`) ou des utilisateurs par identifiant (`type: "users"`) dans `flow.json` déclenche l'avertissement `PEOPLE_NOT_PORTABLE` ; dans le concepteur, les utilisateurs précis comme les départements choisis par nom sont stockés par environnement et omis des exports.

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

- **Nœuds et modes** : `key` doit être unique dans tout l'arbre, commencer par une lettre minuscule et rester stable. Les types de nœuds intégrés sont `approve`, `handle`, `branch` et `cc` ; Pro ajoute `parallel` (validation parallèle) et `subflow`. `approve` et `handle` prennent en charge `mode: "any"` (par défaut), `"all"` (ajoutez `sequential: true` pour une validation séquentielle) et `"vote"` sur Pro (`passCount` / `passPercentage`).
- **Validation parallèle (`parallel`, Pro+)** : déclare au moins deux branches d'approbation sous `config.branches: [{ when?, node }]` (chaque `node` doit être un nœud `approve` autonome ; aucune imbrication de nœud de traitement, copie, branche, sous-flux ou parallèle n'est autorisée) ainsi que `config.join: { mode: "all" | "any", shortCircuit?: boolean, onReject?: "reject" | "return" | "continue" }`. Une expression `when` impossible à évaluer inclut cette branche par défaut ; les conditions et sous-flux en aval peuvent lire `steps.<key>.outcome`, `steps.<key>.values.approvedCount` / `rejectedCount` / `totalCount` et `steps.<branchKey>.outcome`.
- **Sous-flux (`subflow`, Pro+)** : requiert la clé de validation cible `config.flow`, avec en option `initiator` (par défaut `[{"type":"applicant","params":{}}]`, doit résoudre vers un unique utilisateur actif ; `type: "users"` est rejeté — utilisez `{"type":"env"}` pour des personnes nommées), `start` (`"auto"` / `"manual"`), `input` (`{ "<childField>": "<parentFieldOrResult>" }`), `output` (`{ "<childField>": "<parentFieldOrEmpty>" }`), `onRejected` (`"reject"` / `"return"` / `"continue"`) et `onCancelled` (`"cancel"` / `"return"`).
- **Réglages des actions** : `actions` sur un nœud accepte `approveNeedsComment`, `reject`, `rejectNeedsComment`, `doneNeedsComment`, `return` (`applicant` / `previous` / nœuds déjà traversés), `transfer`, `delegate` et `addSigner` (`next` / `back`) sur Pro, ainsi que les actions personnalisées sous `extensions`.
- **Branches conditionnelles** : chaque branche comporte une expression `when` ou `else: true` (exactement une branche `else`, placée en dernier). Les expressions prennent en charge `values.<field>`, `applicant.<field>`, `steps.<key>.outcome`, `steps.<key>.values.<field>`, les comparaisons, `and`/`or`/`not`, `in [...]`, les opérateurs d'ensemble pour sélections multiples (`hasAny [...]`, `hasAll [...]`) et l'arithmétique sans appel de fonction ; toute erreur d'évaluation vaut `false`.
- **Formats d'intervenants** : `{ "type": "role", "params": { "roles": ["finance"] } }`, `{ "type": "env" }` ou `{ "type": "users", "params": { "userIds": ["12"] } }` (émet l'avertissement `PEOPLE_NOT_PORTABLE` ; `cc` accepte aussi `{ "type": "applicant" }` ; Pro ajoute `userField` du formulaire et `nodeAssignee`). Les anciens champs `envScope` et `scopes` de premier niveau dans `env.json` sont retirés et lus uniquement par rétrocompatibilité.

Lorsque le plugin départements est activé, les applications en cours d'exécution ainsi que les commandes hors ligne `approvals check` / `build` / `verify` prennent en charge les intervenants basés sur l'organigramme (`departmentIds` déclenche toujours l'avertissement `PEOPLE_NOT_PORTABLE` ; privilégiez les règles relatives ou les surcharges par environnement) :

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
