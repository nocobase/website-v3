---
title: "Personnalisation"
description: "Adaptez NocoITAM à votre activité : ce qui se configure directement dans l’interface et les fichiers de code à modifier pour personnaliser les pages, permissions, flux et agents."
---

De nombreux ajustements se font directement dans l’interface, sans toucher au code. Lorsqu’il faut modifier le code, nous vous recommandons de confier la tâche à un agent de code, qui identifie les détails et les vérifications à mener en suivant le fichier `AGENTS.md` du dépôt. Pour modifier des champs ou ajouter des tables, consultez [Modèle de données](data-model.md#change-the-data-model).

**Ce que vous pouvez modifier dans l’interface**

| Élément à personnaliser | Emplacement |
| --- | --- |
| Enregistrer quelques informations supplémentaires pour un type d’actif | **Reference data › Categories** : modifiez les **Extended fields** de la catégorie |
| Dotation standard pour les nouveaux collaborateurs | **Reference data › Departments** : les **Onboarding kits** de chaque département et poste |
| Formats de numérotation, délais de rappel, devise et fuseau horaire | **System settings › Business settings** ; consultez [Paramètres métier](settings.md) |
| Qui peut valider les bons de commande et les mises au rebut | **System settings › Business settings › General** ; consultez [Qui peut valider](settings.md#who-may-approve) |
| Connexions MDM et règles de revue | **System settings › Business settings › MDM** ; consultez [Connecter Intune et Jamf](device-sync.md) |
| Rôles de chaque membre et permissions de chaque rôle | **System settings › Users** et **System settings › Roles & permissions** ; consultez [Rôles et permissions](roles-and-permissions.md) |
| Règles internes, dotations standard, budgets et cycles de remplacement | **System settings › AI › Business guidance**, suivi par l’ensemble des agents |
| Méthode de travail de l’IA | **System settings › AI › Skills**, ainsi que les skills et instructions propres à chaque agent sur sa page dans **Agents** ; les modifications prennent effet immédiatement |
| Déclenchement automatique des agents en arrière-plan et formulaires proposant AI organise | Les interrupteurs dans **Agents** |
| Modèle d’IA utilisé | La page de chaque agent dans **Agents** ; par défaut, le modèle de chat par défaut du système configuré dans **System settings › AI › Model services** |
| Langue dans laquelle l’IA rédige | **AI working language** dans **System settings › Business settings › General** |
| Colonnes, tri et filtre appliqués à l’ouverture d’une liste | **Table settings** sur la liste ; consultez [Paramètres de tableau](devices.md#table-settings) |

Un skill intégré que vous avez modifié n’est plus écrasé lors des mises à niveau ; les skills non modifiés sont automatiquement mis à jour avec le nouveau contenu au démarrage de la nouvelle version.

**Règles à respecter avant de modifier le code**

- **Les textes passent par la traduction** : chaque chaîne affichée dans l’interface se trouve dans `client/locales/`, à raison d’un fichier par langue parmi les 12 langues prises en charge. Consultez [Localisation](../../core/developing-apps/localization.md).
- **Les API gèrent leur propre sécurité** : toute nouvelle API `/api` effectue ses propres vérifications d’authentification et de permissions, est déclarée dans la documentation API et renvoie la structure d’erreur standard. La logique métier se place dans les services sous `server/providers/itam/`. Consultez [Routes HTTP et API](../../core/developing-apps/apis-and-services.md) et [Authentification, permissions et périmètres de données](../../core/developing-apps/authentication-and-permissions.md).
- **Les tests vont dans `tests/`** : testez chaque API en étant connecté, déconnecté et sans permission.

**Ajouter une page**

1. Créez le composant de page dans `client/pages/itam/` et exportez-le par défaut ; consultez [Pages, routes et navigation](../../core/developing-apps/pages-routes-and-navigation.md).
2. Déclarez la route et son emplacement dans le menu dans `client/routes.ts`. Une page dotée d’une entrée de menu devient automatiquement une autorisation de page, identifiée par le nom de la route.
3. Si la page a besoin de données serveur, ajoutez une API dans `server/routes/itam/` et placez la logique métier dans un service.
4. Rendez la page accessible aux rôles IT : les autorisations de rôle des instances existantes n’étant pas réécrites, ajoutez la page dans `ADDED_PAGES` dans `server/providers/itam/reconcile-grants.ts` pour qu’elle soit ajoutée au démarrage, ou demandez à un administrateur de la cocher dans **System settings › Roles & permissions**.

**Ajuster les permissions et les flux**

- **Nouvelle opération métier** : ajoutez-la dans `actions` pour la table concernée dans `server/providers/itam/collections.ts`, ainsi que le libellé de son autorisation. La page de gestion des rôles en déduit la liste des opérations accordables.
- **Statuts et transitions** : définis dans `server/lifecycles/`. Les fiches existantes renvoient à la version 1 d’une définition ; pour modifier des statuts, des transitions ou des conditions, ajoutez une nouvelle version plutôt que de modifier la version 1.
- **Flux de validation** : les validations des bons de commande et des mises au rebut reposent sur le plugin Approvals, avec des flux définis dans `approvals/purchase-order` et `approvals/disposal`. Les clés des flux et les noms des fonctions utilisées étant enregistrés avec chaque validation, ne les renommez pas. Un administrateur doit activer toute nouvelle version d’un flux dans **System settings › Approvals**.
- **Permissions par défaut des deux rôles métier** : les données initiales ne les écrivent qu’une seule fois, lors de la première installation, et les démarrages ultérieurs ne les réécrivent pas. Après toute modification des permissions, exécutez `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts`. N’accordez jamais de permissions métier à tous les utilisateurs connectés et n’élargissez pas le rôle intégré **Member**.

**Modifier les agents**

| Élément à modifier | Emplacement |
| --- | --- |
| Contenu initial des skills intégrés | `ai/skills/<name>/SKILL.md`. Lorsque vous modifiez un skill déjà livré, ajoutez le hash de la version remplacée dans `server/providers/itam-agents/shipped-skills.ts`, afin que les skills installés non personnalisés soient mis à jour automatiquement |
| Instructions et outils d’Asset Steward | `server/providers/itam-agents/` : instructions de base dans `preset.ts`, méthode de travail dans `skill.ts`, outils dans `assistant.ts`, requêtes dans `reads.ts` |
| Instructions par défaut des agents en arrière-plan (modifiables sur la page de chaque agent) | Règles partagées dans `server/providers/itam-agents/work-agents.ts` ; **Approval assistant** dans `server/providers/itam/approval-review.ts`, **MDM difference follow-up** dans `device-sync-followup.ts` |
| AI organise, diagnostics et lecture de documents | `server/providers/itam/ai-reading.ts` |
| Opérations qu’un plan peut contenir | `server/providers/itam/ai-writes.ts` et `server/routes/itam/ai-records.ts` |

L’**Approval assistant** et **MDM difference follow-up** disposent chacun d’un jeu de cas d’évaluation (`server/providers/itam/evals/`). Avant de modifier un skill ou des instructions, ou de changer de modèle, appelez `POST /api/itam/ai/evals/approval-review` ou `POST /api/itam/ai/evals/device-sync` avec un compte disposant de la permission sur les paramètres métier. L’endpoint exécute chaque cas avec le modèle de chat par défaut actuel et renvoie le nombre de cas réussis ainsi que les problèmes relevés pour chacun.

Quelles que soient vos modifications, toute écriture d’un agent passe par un plan ou une suggestion et ne s’exécute qu’après confirmation humaine ; un agent ne voit en outre que les données accessibles à l’utilisateur courant. Pour en savoir plus, consultez [Agents](agents.md).
