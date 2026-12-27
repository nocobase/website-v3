---
title: "Personnalisations courantes"
description: "Ajoutez des pages et des rapports à NocoCRM, ajustez les validations et les permissions, modifiez les skills et instructions des Agents, et identifiez les fichiers impactés par chaque changement."
---

Cette page recense les personnalisations les plus courantes et indique où chacune s'effectue. Pour modifier des champs, des options ou des tables, consultez [Modèle de données](data-model.md#changing-the-data-model). De nombreux ajustements se font directement dans l'interface sans toucher au code. Lorsqu'une modification de code s'impose, confiez-la à un agent de code : il s'appuie sur le fichier `AGENTS.md` du dépôt pour respecter les conventions et exécuter les vérifications.

## Règles à respecter avant de modifier le code

- **Tout texte passe par la traduction** : chaque chaîne d'interface réside dans `client/locales/crm/`. `index.ts` contient l'anglais et le chinois, et chacune des 10 autres langues dispose de son propre fichier ; si une entrée manque, la vérification des types échoue. Les textes produits par l'IA (noms de tâches, noms d'étapes, titres de plans, consignes métier intégrées, etc.) résident dans `server/locales/crm-ai/texts/`, à raison d'un fichier par langue pour les 12 langues, et un test vérifie que chaque langue est complète. Consultez [Localisation](../../core/developing-apps/localization.md).
- **Chaque endpoint gère sa propre sécurité** : tout nouvel endpoint `/api` assure ses propres contrôles d'authentification et de permissions, est déclaré dans la documentation API et utilise la structure d'erreur partagée. Consultez [Routes HTTP et API](../../core/developing-apps/apis-and-services.md) et [Authentification, permissions et portées de données](../../core/developing-apps/authentication-and-permissions.md).
- **Les tests vont dans `tests/`** : testez chaque endpoint en mode connecté, déconnecté et sans permission.

## Ajouter une page ou un rapport

**Pages**

1. Créez le composant de page dans `client/pages/` et exportez-le par défaut ; consultez [Pages, routes et navigation](../../core/developing-apps/pages-routes-and-navigation.md). Lorsqu'une page possède des sous-pages ou des fichiers utilitaires dédiés, créez un dossier contenant un fichier `index.tsx`.
2. Déclarez la route dans `client/routes.ts` : son nom, son chemin, `auth: 'required'`, `authz: page('<name>')`, un `componentLoader` chargé paresseusement (lazy) et `navigation` pour le groupe de menu dans lequel elle s'insère. Les pages de paramètres se déclarent dans `client/pages/settings/routes.ts`.
3. Si la page a besoin de données serveur, ajoutez un endpoint dans `server/routes/`, enregistrez-le dans `server/routes/crm.ts` et ajoutez son chemin dans `server/routes/crm-paths.ts` afin qu'il soit couvert par le contrôle d'authentification. Placez la logique métier dans un service sous `server/providers/crm/`, et lisez les données via `CrmService` avec l'utilisateur courant pour que les permissions sur les fiches s'appliquent.
4. **Rendre la page accessible aux rôles commerciaux** : une page sans autorisation ne s'ouvre que pour les administrateurs. Ajoutez la page à `crmPages` dans `server/providers/crm/resources.ts`, et les nouvelles installations l'autoriseront automatiquement. Les jeux de permissions d'un système existant n'étant pas réécrits, un administrateur doit la cocher dans **System settings › Roles & permissions**.

**Rapports**

Les rapports existants sont calculés dans `server/providers/crm/reports.ts`, `statistics.ts` et `dashboard.ts`, renvoyés par `/api/dashboard` et affichés par `client/components/crm/dashboard-reports.tsx`. Pour ajouter un rapport, ajoutez une fonction de calcul à cet endroit, incluez son résultat dans la réponse de l'endpoint, ajoutez une carte graphique et renseignez ses textes.

## Ajuster les validations et les permissions

**Ce que vous pouvez modifier dans l'interface**

| Élément à modifier | Emplacement |
| --- | --- |
| Qui peut valider | **System settings › Users** : attribuez le rôle **Sales manager** aux membres concernés ; toute personne qui le détient est valideur |
| Champs sur les entreprises et les contacts | **System settings › Custom fields** ; consultez [Champs personnalisés](custom-fields.md) |
| Rôles de chaque utilisateur | **System settings › Users** |
| Actions autorisées pour chaque rôle | **System settings › Roles & permissions** : consultation, création, modification et suppression pour chaque type de fiche et portée d'accès ; capacités telles que l'attribution, la validation, l'export et l'envoi sur WhatsApp ; accès aux pages |
| Quand une validation est requise | **System settings › AI › Skills** : modifiez les critères de validation dans les deux skills `opportunity-follow-up` et `approval-review`, en veillant à les garder identiques. **Opportunity follow-up** s'en sert pour déterminer quelles conditions nécessitent une validation, et **Approval review** s'appuie dessus pour formuler sa recommandation |

Les critères de validation servent de consignes aux Agents et ne constituent pas des règles bloquantes : rien dans le code n'empêche une opportunité d'avancer sans validation préalable.

**Ce qui nécessite une modification du code**

- **Étapes de validation et valideurs** : le flux est défini dans `approvals/deal/` et exécuté par le plugin Approvals. Après modification, la nouvelle version arrive en tant que version candidate qu'un administrateur active dans **System settings › Approvals** ; les demandes en cours se terminent sur la version avec laquelle elles ont démarré.
- **Statuts et transitions de validation** : dans `server/providers/crm/approvals.ts`, reliés au flux dans `approval-flow.ts`.
- **Sujets de validation** : modifiez les options de sujet dans `schema.ts`, les textes dans `client/locales/crm/` et les libellés de sujets de chaque langue (`topicNames`) dans `server/locales/crm-ai/texts/`.
- **Jeux de permissions commerciaux par défaut** : définis dans `crmPermissionSet` au sein de `resources.ts`. Le seed les écrit une seule fois lors de la première installation, et les démarrages ultérieurs ne les réécrivent jamais. Un objet ou une action que vous ajoutez apparaît sur la page de gestion des rôles dès qu'il est enregistré dans `resources.ts`.
- **Après toute modification des permissions, exécutez** `pnpm exec vitest run tests/logic/authorization-assignment-safety.test.ts`. N'accordez pas de permissions métier à l'ensemble des utilisateurs connectés et n'élargissez pas le rôle membre intégré.

Pour en savoir plus, consultez [Rôles et permissions](roles-and-permissions.md) et [Validations](approvals.md).

## Modifier les skills et les instructions des Agents

NocoCRM intègre sept Agents : le **Sales Expert** dans les conversations, et six Agents en arrière-plan : **Lead follow-up**, **Opportunity follow-up**, **Approval review**, **Task preparation**, **Company signals** et **Form capture**. Tous s'exécutent sur le plugin Agents.

**Ce que vous pouvez modifier dans l'interface**

| Élément à modifier | Emplacement |
| --- | --- |
| Le contenu des skills de méthode | **System settings › AI › Skills** ; les modifications prennent effet immédiatement |
| Le modèle, les skills et les instructions d'un Agent en arrière-plan | **AI › Agents** : ouvrez l'Agent et modifiez-les dans **Settings** |
| Les déclencheurs automatiques d'un Agent en arrière-plan | Les interrupteurs de chaque Agent dans **AI › Agents** |
| Présentation de l'entreprise, tarifs produits, rythme de relance | **System settings › AI › Business guidance** ; les conversations comme les exécutions en arrière-plan s'y conforment, à l'exception de **Company signals** |
| La langue de travail de l'IA | **System settings › Business settings** |
| Les modèles utilisables dans les conversations | **Available models** sur le **Sales Expert** dans **AI › Agents** |
| Les services de modèles | **System settings › AI › Model services** |

Un skill intégré que vous avez modifié n'est plus mis à jour lors d'une mise à niveau de NocoCRM. Un skill que vous n'avez pas modifié est mis à jour avec le nouveau contenu au démarrage de la nouvelle version.

**Ce qui nécessite une modification du code**

- **Le contenu initial des skills intégrés** : dans `ai/skills/<name>/SKILL.md`, au nombre de six. Pour ajouter un skill, créez un dossier, ajoutez son nom à `METHOD_SKILLS` dans `server/providers/crm-agents/skill.ts`, puis écrivez le code qui le lit.
- **Le prompt système du Sales Expert** : assemblé dans le code et non modifiable depuis l'interface. Les instructions de base se trouvent dans `crm-agents/preset.ts`, les règles de conversation dans `rules.ts`, et les méthodes d'interrogation et de proposition de plans de modification dans `skill.ts`.
- **Le fonctionnement des Agents en arrière-plan** : les règles partagées résident dans `crm-agents/background.ts`. Le prompt de chaque Agent se trouve dans `server/providers/crm/` : `lead-evaluation.ts`, `opportunity-evaluation.ts`, `approval-review.ts`, `task-preparation.ts`, `company-signals.ts` et `form-capture.ts`. Les éléments propres aux formulaires de nouveau lead et de nouvelle opportunité résident dans `lead-capture.ts` et `opportunity-capture.ts`.

Quelles que soient vos modifications, un Agent n'écrit de données qu'à travers un plan de modification exécuté après confirmation d'un humain, et ne voit que les mêmes données que l'utilisateur courant.

Pour en savoir plus, consultez [Agents](agents.md).
