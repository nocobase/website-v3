---
title: "Modèle de données"
description: "Les tables, champs et valeurs de NocoCRM, les relations entre fiches, et comment ajouter des champs, modifier des options ou créer de nouvelles tables."
---

Cette page décrit les tables, les champs et les relations entre fiches de NocoCRM, ainsi que la marche à suivre pour faire évoluer le modèle de données. Les définitions complètes des champs figurent dans `server/providers/crm/schema.ts` au sein du dépôt.

## Conventions générales

- **Tables** : chacun des six objets métier possède sa propre table : `crmLeads`, `crmCompanies`, `crmContacts`, `crmOpportunities`, `crmTasks`, `crmApprovals`.
- **Relations** : les fiches se référencent entre elles via des champs d'identifiant (`id`). La base de données ne comporte pas de contraintes de clé étrangère ; c'est `CrmService` qui garantit l'intégrité des relations.
- **Définitions de champs** : elles se trouvent dans `schema.ts`. Les formulaires, les listes, la validation, la documentation API ainsi que l'import et l'export en sont tous générés.
- **Champs personnalisés** : champs ajoutés par un administrateur aux entreprises et aux contacts depuis l'interface. Leurs définitions sont stockées dans la ligne `customFields` de `crmSettings`, leurs valeurs sont enregistrées en JSON dans le champ `customFields` de la fiche, et aucune migration n'est nécessaire ; consultez [Champs personnalisés](custom-fields.md).
- **Options** : elles se trouvent également dans `schema.ts` et ne peuvent pas être ajoutées ni supprimées depuis l'interface ; leurs libellés d'affichage résident dans `client/locales/crm/`. L'IA dispose de sa propre copie des libellés pour les étapes d'opportunité, les sujets de validation, les statuts de validation et les rôles des contacts dans une opportunité, dans `server/locales/crm-ai/texts/`.
- **Base de données** : SQLite par défaut ; PostgreSQL et MySQL sont également pris en charge. Les noms de tables et de colonnes en base de données utilisent des underscores (`_`), par exemple `crm_leads` et `owner_id`.

## Relations entre fiches

| Fiche | Associée à | Champs |
| --- | --- | --- |
| Contact | Entreprise | `companyId` |
| Opportunité | Entreprise, contacts impliqués | `companyId`, `contacts` |
| Validation | Opportunité | `opportunityId` |
| Tâche | Lead, entreprise, opportunité | `leadId`, `companyId`, `opportunityId` |
| Lead | L'entreprise, le contact et l'opportunité issus de sa conversion | `convertedCompanyId`, `convertedContactId`, `convertedOpportunityId` |
| Chronologie | Toute fiche | `entity`, `recordId` |

## Objets métier

### Leads

Les leads (`crmLeads`) contiennent des opportunités potentielles ou des clients potentiels non encore confirmés.

| Champ | Description |
| --- | --- |
| `name`, `phone`, `email`, `linkedin`, `jobTitle`, `gender` | Nom, téléphone, e-mail, profil LinkedIn, poste et genre du contact |
| `company`, `website`, `industry`, `employees`, `annualRevenue`, `currency`, `country`, `state`, `city`, `address`, `companyDescription` | Nom, site web, secteur d'activité, effectif, chiffre d'affaires annuel et sa devise, pays / région, État / province, ville, adresse et présentation de l'entreprise |
| `message`, `attachments` | Message d'origine et pièces jointes |
| `source` | Source |
| `status`, `invalidReason` | Statut : `New`, `Working`, `Nurturing`, `Converted`, `Invalid` ; un motif d'invalidité est requis lorsque le statut vaut `Invalid` |
| `pooledAt` | Date d'entrée du lead dans le pool de leads ; un lead dont `ownerId` est vide se trouve dans le pool |
| `customFields` | Valeurs des champs personnalisés de l'entreprise et du contact, transmises respectivement lors de la conversion du lead |
| `convertedAt`, `convertedCompanyId`, `convertedContactId`, `convertedOpportunityId` | Date de conversion du lead et identifiants de l'entreprise, du contact et de l'opportunité créés lors de cette conversion |

### Entreprises

Les entreprises (`crmCompanies`) recensent les organisations ou sociétés avec lesquelles vous entretenez une relation commerciale.

| Champ | Description |
| --- | --- |
| `name`, `website`, `linkedin`, `industry`, `employees`, `annualRevenue`, `currency`, `country`, `state`, `city`, `address`, `description` | Nom, site web, profil LinkedIn, secteur d'activité, effectif, chiffre d'affaires annuel et sa devise, pays / région, État / province, ville, adresse et présentation de l'entreprise |
| `type` | Type : `Direct customer`, `Partner`, `Reseller`, `Other` |
| `source` | Source |
| `status`, `churnReason` | Statut : `Prospect`, `Qualified`, `Customer`, `Inactive`, `Churned` ; un motif de perte est requis lorsque le statut vaut `Churned`. Une entreprise issue de la conversion d'un lead reçoit le statut `Qualified` et passe à `Customer` dès qu'une de ses opportunités est gagnée |
| `attachments` | Fichiers |
| `customFields` | Valeurs des champs personnalisés |
| `signalsWatched`, `signalsCheckedAt` | Indique si les signaux de l'entreprise sont surveillés, et la date de la dernière vérification |

### Contacts

Les contacts (`crmContacts`) représentent les interlocuteurs au sein des entreprises clientes.

| Champ | Description |
| --- | --- |
| `name`, `phone`, `email`, `linkedin`, `jobTitle`, `gender` | Nom, téléphone, e-mail, profil LinkedIn, poste et genre du contact |
| `companyId`, `employed`, `primary` | Entreprise rattachée, indication si la personne y travaille toujours et si elle constitue le contact principal de l'entreprise |
| `customFields` | Valeurs des champs personnalisés |
| `source` | Source |

### Opportunités

Les opportunités (`crmOpportunities`) regroupent les affaires en cours ou déjà clôturées, et suivent l'ensemble du cycle, du premier contact jusqu'à la conclusion.

| Champ | Description |
| --- | --- |
| `name` | Nom de l'opportunité |
| `companyId` | Entreprise associée |
| `contacts` | Contacts de l'entreprise et leur rôle dans la décision relative à cette opportunité : `Decision maker`, `Champion`, `Evaluator`, `Influencer`, `End user`, `Blocker`, `Other` |
| `description`, `attachments` | Description et fichiers |
| `stage`, `lostReason`, `pauseReason`, `resumeAt`, `closedAt` | Étape : `Initial contact`, `Qualification`, `Validation`, `Proposal`, `Negotiation`, `Contract`, `Won`, `Lost`, `Paused`. Un motif de perte est requis lorsque l'étape vaut `Lost` ; un motif de mise en pause est requis lorsqu'elle vaut `Paused`, avec possibilité d'indiquer une date de reprise. La date de clôture est enregistrée dès que l'étape passe à `Won` ou `Lost` |
| `amount`, `currency`, `expectedCloseAt` | Montant, devise et date de clôture estimée ; par défaut, la devise est celle définie dans les paramètres système |
| `source` | Source |
| `businessType` | Type d'affaire : `New business`, `Expansion`, `Cross-sell`, `Renewal`, `Tender`, `Other` |

### Tâches

Les tâches (`crmTasks`) contiennent les actions à réaliser.

| Champ | Description |
| --- | --- |
| `name` | Titre de la tâche |
| `status` | Statut : `Not done`, `Completed`, `Cancelled` |
| `dueAt`, `completedAt` | Date d'échéance et date d'achèvement |
| `leadId`, `companyId`, `opportunityId` | Lead, entreprise et opportunité associés |
| `internalParticipants` | Collègues participant à la tâche |
| `description`, `result`, `attachments` | Description, résultat et fichiers |

### Validations

Les validations (`crmApprovals`) contiennent les demandes de validation liées à une opportunité.

| Champ | Description |
| --- | --- |
| `name` | Titre de la validation |
| `opportunityId` | Opportunité concernée |
| `topic`, `description`, `attachments` | Sujet, détails de la demande et fichiers ; sujets : `Discount`, `Payment terms`, `Contract terms`, `Commitment`, `Other` |
| `approverId` | Personne ayant tranché ; vide tant que la demande est en attente, période durant laquelle les tâches en attente du plugin Approvals indiquent les valideurs sollicités |
| `status` | Statut : `Draft`, `Pending approval`, `Approved`, `Rejected`, `Withdrawn` |
| `decisionComment`, `submittedAt`, `decidedAt`, `statusChangedAt` | Commentaire de décision, date de soumission, date de décision et date du dernier changement de statut |
| `lifecycleVersion`, `lifecycleDefinition` | Version du processus conservée des versions antérieures ; n'est plus utilisée |

<span id="common-fields"></span>
### Champs communs

Les six objets partagent les champs suivants, omis dans les tableaux ci-dessus. Chaque objet possède également un champ `name`, dont le sens varie selon l'objet et est précisé dans chaque tableau.

| Champ | Description |
| --- | --- |
| `id` | Clé primaire : chaîne UUID de 36 caractères (et non entier auto-incrémenté) |
| `ownerId` | Responsable ; seul un lead peut ne pas en avoir |
| `createdById`, `createdAt`, `updatedAt` | Créateur, date de création et date de mise à jour |

### Options partagées

- **Source** (leads, entreprises, contacts, opportunités) : `Website`, `Marketing`, `Exhibition`, `Search engine`, `AI`, `Customer referral`, `Employee referral`, `Partner`, `Outbound`, `Other`.
- **Effectif** (`employees`) : `1-10`, `11-50`, `51-200`, `201-500`, `501-1000`, `1001-5000`, `5000+`.
- **Secteur d'activité** (`industry`) : 23 options.
- **Devise** (`currency`) : `USD`, `CNY`, `EUR`, `GBP`, `JPY`, `HKD`, `SGD`, `AUD`, `CAD`.

## Autres tables

Outre les six objets métier, NocoCRM comporte les tables ci-dessous. Leurs noms commencent tous par `crm` ; elles stockent la chronologie, les pièces jointes, les paramètres, les plans de modification des agents, les signaux d'entreprise, WhatsApp et d'autres données. Les données relatives aux utilisateurs, aux permissions, à la messagerie, aux tâches planifiées et aux agents eux-mêmes sont stockées et gérées par les plugins NocoBase et ne figurent pas dans ce tableau.

| Table | Contenu |
| --- | --- |
| `crmHistory` | La chronologie : modifications de champs, commentaires et réponses, cartes de suggestions IA et leur statut, fils d'e-mails, conversations WhatsApp, signaux d'entreprise |
| `crmFiles`, `crmFileUploads` | Métadonnées des pièces jointes et identité de la personne les ayant téléversées. Le plugin File de NocoBase stocke le contenu des fichiers sur un espace de stockage ; les fiches les référencent par leur identifiant dans `attachments`, et les fichiers non référencés par aucune fiche pendant 7 jours sont purgés automatiquement chaque matin tôt |
| `crmSettings` | Paramètres stockés sous forme de lignes clé-valeur : la ligne `business` contient les paramètres métier et les consignes métier, la ligne `customFields` les définitions de champs personnalisés ; les autres lignes stockent les interrupteurs d'agents, les modèles et instructions des agents en arrière-plan, le secret d'application WhatsApp, etc. |
| `crmUserPreferences` | La dernière langue d'interface utilisée par chaque personne dans NocoCRM, enregistrée automatiquement à l'ouverture d'une page ; le système l'utilise lorsqu'il traite des fiches pour le compte de cette personne en son absence |
| `crmPlans`, `crmPlanRows` | Les plans de modification proposés par un agent et confirmés par un humain, ainsi que chacune de leurs étapes |
| `crmAiWatches` | Les relances, suggestions de validation ou préparations de tâches déclenchées par un agent depuis une conversation sont enregistrées ici jusqu'à leur achèvement ; le résultat est ensuite renvoyé dans cette conversation et la ligne est supprimée |
| `crmSignals`, `crmSignalChecks` | Les signaux détectés par l'agent Company signals (`Funding`, `Hiring`, `Executives`, `Major news`, `Risk`) et l'historique de chaque vérification |
| `crmWa*` | Les numéros WhatsApp, les contacts et leurs identités WhatsApp, les conversations, les messages et les webhooks reçus |

## Comment la messagerie et WhatsApp sont reliés aux fiches

- **Messagerie** : les messages eux-mêmes sont stockés dans les tables du plugin Mail et ne pointent pas directement vers les fiches NocoCRM. Chaque minute, NocoCRM lit la boîte mail de chaque membre et écrit une entrée `mail` par fil dans la chronologie des fiches associées : les leads non convertis et les contacts sont rapprochés par adresse e-mail, et les entreprises par le domaine de leur site web. Lorsqu'un contact correspond, le fil apparaît également sur son entreprise ainsi que sur les opportunités auxquelles il participe. Tout e-mail envoyé depuis une fiche est en outre enregistré comme tâche terminée.
- **WhatsApp** : un contact WhatsApp est rattaché à un lead ou à un contact via `leadId` ou `contactId`, et est basculé vers le nouveau contact lors d'une conversion ; chaque conversation écrit une entrée `whatsapp` dans la chronologie.

<span id="changing-the-data-model"></span>
## Modifier le modèle de données

Toute évolution du modèle de données commence par une migration de base de données, selon les règles suivantes :

- **Les migrations sont immuables** : une migration fusionnée fait partie de l'historique, et toute correction doit faire l'objet d'une nouvelle migration. Une migration doit être autonome, expliciter chaque champ et chaque index ainsi que le `down` correspondant ; le `name` exporté doit correspondre au nom du fichier. Les migrations s'écrivent à la main : il n'existe pas de commande de génération.
- **Exécuter les migrations** : lancez `pnpm nocobase db apply`, ou redémarrez `pnpm dev`. Tant qu'une migration n'est pas encore fusionnée, vous pouvez la rejouer avec `pnpm nocobase db redo`.
- **Ne modifiez pas les fichiers générés** : `database/main/collections/` est généré à partir des migrations.
- **Tests** : testez les méthodes `up` et `down` de votre migration sur une véritable base de données ; consultez `tests/logic/ai-watches-migration.test.ts`.

Pour apprendre à rédiger des migrations, consultez [Créer des tables et initialiser des données](../../core/developing-apps/data-models-and-migrations.md).

<span id="add-a-field"></span>
### Ajouter un champ

Pour ajouter un champ aux entreprises ou aux contacts, vérifiez d'abord si un [champ personnalisé](custom-fields.md) suffit : il ne nécessite aucun code. Lorsque le champ doit figurer dans le code, prenons l'exemple de l'ajout d'un champ « Numéro de contrat » `contractNo` aux opportunités :

1. **Écrire la migration** : créez un fichier dans `database/main/migrations/` en respectant le format de nommage existant, par exemple `202612010001_crm_opportunity_contract_no.ts`. Dans `up`, ajoutez le champ avec `builder.alterCollection('crmOpportunities', ...)` ; dans `down`, supprimez-le. Exécutez ensuite la migration.
2. **Ajouter la définition du champ** : ajoutez le champ à `definitions.opportunities.fields` dans `server/providers/crm/schema.ts`, en précisant son type, son caractère obligatoire et ses options ; pour l'afficher dans la liste, ajoutez-le aussi à `columns`. Une fois cette étape réalisée, la validation côté serveur, la documentation API, les formulaires de création et de modification, les colonnes de liste et l'import-export l'intègrent tous automatiquement.
3. **Règles métier** (facultatif) : les validations croisées entre champs prennent place dans la branche opportunité de `CrmService.save`. Levez une `CrmError` accompagnée d'un code d'erreur, puis ajoutez le message d'erreur aux textes d'interface.
4. **Page de détail** : la section des détails d'une page de fiche est mise en page manuellement. Ajoutez le champ au groupe de détails de l'opportunité dans `client/pages/crm-entity-detail.tsx` ; les icônes de champs se trouvent dans `client/components/crm/field-icons.tsx`.
5. **Textes** : ajoutez `contractNo: ['Contract no.', '合同编号']` dans `fields` au sein de `client/locales/crm/index.ts`, puis ajoutez une entrée correspondante dans chacun des 10 autres fichiers de langue.
6. **IA** (facultatif) : la capture de formulaire et la relance d'opportunité ne renseignent que les champs figurant dans des listes fixes. Pour que l'IA reconnaisse ou mette à jour ce champ, ajoutez-le aux listes de champs dans `opportunity-capture.ts` et `opportunity-evaluation.ts`. De la même manière, la conversion de lead ne copie que les champs listés ; consultez `conversion.ts`.
7. **Tests** : pour l'API, consultez `tests/logic/crm/records.test.ts` ; pour le formulaire et la page de détail, consultez `tests/components/crm-form.test.tsx`.

Aucune modification des permissions n'est requise : les droits des rôles commerciaux sur les opportunités couvrent tous les champs, de sorte que le nouveau champ est inclus automatiquement.

### Modifier des options

Les options telles que la source, l'étape, le statut et le type résident dans `schema.ts` et ne nécessitent aucune migration. Pour ajouter ou supprimer une option, mettez à jour simultanément les options dans la définition du champ, `defaultSettings.options` et les libellés d'options dans les 12 fichiers de langue. Pour les étapes d'opportunité, les sujets de validation ou les statuts de validation, mettez aussi à jour les libellés utilisés par l'IA (`stageNames`, `topicNames`, `statusNames`) dans les 12 fichiers de `server/locales/crm-ai/texts/`. Les anciennes valeurs présentes dans les fiches existantes ne sont pas modifiées automatiquement : traitez ces fiches avant de supprimer une option.

Les rôles des contacts dans une opportunité constituent une exception : ils ne figurent pas dans `schema.ts`, mais sont déclarés séparément dans la validation serveur, le formulaire, la page de détail et les prompts de l'IA, où les libellés utilisés par l'IA portent le nom `roleNames`. Pour les modifier, nous recommandons de confier la tâche à un agent de code afin qu'il repère tous les emplacements concernés.

### Ajouter une table

Déterminez d'abord la nature de la table :

**Elle stocke uniquement les données d'une fonctionnalité dédiée**, comme la table des signaux d'entreprise (`crmSignals`) ou celle des traitements IA attendus par une conversation (`crmAiWatches`) :

1. Écrivez une migration qui crée la table avec `builder.createCollection('crm<Name>', ...)` ; le nom de la table commence par `crm`.
2. Écrivez un service dans `server/providers/crm/` chargé de lire et d'écrire dans cette table.
3. Si des pages en ont besoin, ajoutez une API dans `server/routes/`, enregistrez-la dans `server/routes/crm.ts` et ajoutez son chemin dans `server/routes/crm-paths.ts` afin qu'elle soit couverte par la vérification d'authentification.

**Il s'agit d'un nouveau type d'objet métier** nécessitant une liste, une page de détail, des permissions ainsi que l'import et l'export, à l'instar des leads et des opportunités. Cette évolution est plus conséquente :

1. Écrivez une migration qui crée la table, en incluant les [champs communs](#common-fields).
2. Ajoutez-le au type `Entity` et à `definitions` dans `schema.ts`. L'API, la documentation API, les formulaires, les listes, l'import-export et la ressource de permission sont tous générés à partir de ces définitions.
3. Ajoutez son nom anglais et son paramètre de chemin dans `objectNames` au sein de `server/routes/schemas/records.ts`.
4. Ajoutez-le avec son icône à la liste des pages de fiches dans `client/routes.ts` ; la section des détails de sa page de détail est mise en page manuellement dans `client/pages/crm-entity-detail.tsx`.
5. Il apparaît automatiquement dans la liste des objets sur la page de gestion des rôles. Ses pages s'ajoutent à `crmPages` dans `server/providers/crm/resources.ts` et, sur un système existant, un administrateur doit également les autoriser dans **System settings › Roles & permissions**.
6. Ajoutez son nom, ses champs et ses options dans les 12 fichiers de langue.

La recherche globale, la chronologie, le **Sales Expert**, **To decide** et d'autres fonctionnalités tiennent également des listes des six objets. Nous recommandons de confier cette tâche à un agent de code en lui demandant de prendre un objet existant (les validations, par exemple) comme modèle pour repérer chaque endroit à compléter.
