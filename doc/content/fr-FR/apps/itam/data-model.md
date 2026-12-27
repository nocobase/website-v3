---
title: "Modèle de données"
description: "Les tables de NocoITAM, leurs principaux champs et valeurs, les relations entre fiches et la procédure pour ajouter des champs ou des tables."
---

Cette page présente les tables et les principaux champs de NocoITAM, ainsi que la manière de faire évoluer le modèle de données. Les tables sont définies dans les migrations situées dans `database/main/migrations/` ; `server/providers/itam/collections.ts` recense les champs et actions de chaque table tels que les voit le système d’autorisation.

Conventions générales :

- **Clé primaire** : `id` est une chaîne de caractères. Les fiches créées en cours d’exécution utilisent des UUID ; les fiches issues des données initiales (seeds) utilisent des identifiants lisibles tels que `cat-laptop` et `loc-hq`.
- **Relations** : les fiches sont reliées par des champs d’identifiant tels que `modelId` et `locationId`. La base de données ne comporte pas de contraintes de clé étrangère ; ce sont les services qui garantissent l’intégrité des relations.
- **Champs communs** : la plupart des tables disposent de `createdById`, `createdAt` et `updatedAt` ; les équipements, le stock, les licences et les documents métier comportent également un responsable, `ownerId`.
- **Statut** : le statut des équipements, bons de commande, réparations, tâches d’audit et mises au rebut évolue uniquement via des transitions de cycle de vie. Ces transitions sont définies dans `server/lifecycles/`, et chaque transition est journalisée.
- **Champs étendus** : le champ `fieldTemplate` d’une catégorie définit les champs étendus de ce type d’actif, et leurs valeurs sont stockées dans le champ `attributes` des équipements, du stock et des licences ; le champ `attributes` d’un modèle fournit les valeurs par défaut des nouveaux équipements.
- **Champs de coût** : les prix, valeurs comptables et champs similaires ne sont renvoyés qu’aux rôles autorisés à les consulter ; ils sont signalés comme champs de coût dans les tableaux ci-dessous.
- **Base de données** : SQLite par défaut (`storage/itam.sqlite`) ; PostgreSQL et MySQL sont également pris en charge.

## Tables

**Données de référence**

| Table | Contenu | Principaux champs |
| --- | --- | --- |
| `categories` | Catégories, sous forme d’arborescence | `parentId` ; `appliesTo`, le type d’actif : `device` équipement, `accessory` accessoire, `consumable` consommable, `component` composant, `entitlement` licence ; `requiresSerial`, `assignableToPerson` ; cycles d’amortissement, de garantie, de remplacement et d’audit ; `fieldTemplate`, les champs étendus |
| `models` | Modèles | `categoryId`, `manufacturerId`, `code`, `specification`, photo, `warrantyMonths`, `releaseDate`, `eolDate`, `eosDate`, `attributes` |
| `softwareProducts` | Produits logiciels | `manufacturerId`, `categoryId`, `deliveryMethod`, `website` |
| `manufacturers` | Fabricants | `website`, `supportUrl`, `supportPhone`, `supportEmail` |
| `vendors` | Fournisseurs | `types`, personne de contact, téléphone, e-mail, adresse, site web |
| `locations` | Emplacements, sous forme d’arborescence | `parentId`, `type`, `address` |
| `departments` | Départements, sous forme d’arborescence | `parentId`, `managerId`, `positions` (la liste des postes) |
| `onboardingKits` | Dotations standard d’intégration | `departmentId`, `position`, `items` (modèles, catégories ou produits logiciels, avec quantités) |
| `people` | Collaborateurs | `employeeNo`, `email`, `departmentId`, `position`, `locationId` (bureau), `userId` (compte utilisateur lié), `employmentStatus` : `pending` arrivée prévue, `active` actif, `left` parti ; `hireDate`, `leaveDate`, `onboardingOwnerId` (responsable d’intégration) |

**Actifs**

| Table | Contenu | Principaux champs |
| --- | --- | --- |
| `devices` | Équipements, une fiche par unité | `deviceNo`, `serialNo`, `modelId` (avec `categoryId` et `manufacturerId` repris du modèle) ; `status` : `inStock` en stock, `inUse` en service, `onLoan` en prêt, `inRepair` en réparation, `retired` retiré, `pendingDisposal` en attente de mise au rebut, `disposed` mis au rebut, `lost` perdu ; `ownership` : `owned` propriété de l’entreprise, `leased` loué, `borrowed` emprunté, `byod` équipement personnel du collaborateur ; `assigneeType` et `assigneeId`, attribué à une personne, un emplacement ou un équipement ; dates d’échéance des réservations et des prêts ; `locationId`, `departmentId`, `vendorId`, `purchaseOrderId` ; `warrantyEndDate`, `plannedReplacementDate`, `lastAuditedAt` ; champs de coût `purchasePrice`, `bookValue`, `depreciatedAmount` |
| `stockItems` | Accessoires, consommables et composants, une fiche par lot | `kind` : `accessory`, `consumable`, `component` ; `categoryId`, `modelId`, `locationId` ; `totalQuantity`, `usedQuantity`, `minimumQuantity` (seuil minimal) |
| `stockHoldings`, `stockMovements` | Détenteurs du stock et historique de chaque entrée, sortie, reprise et ajustement | `holderType`, `holderId`, `quantity` ; `type` et source du mouvement |
| `entitlements` | Licences ; les licences perpétuelles et les abonnements partagent une même table | `kind` : `perpetual` perpétuelle, `subscription` abonnement ; `softwareProductId` ; `licensingModel` : `perUser` par utilisateur, `perDevice` par équipement, `site` licence site, `free` gratuit ; `seatCount`, `assignedCount`, `complianceStatus` : `compliant` conforme, `overAllocated` surattribuée, `idle` inutilisée ; `productKey` (son affichage requiert une autorisation distincte) ; `startDate`, `expiryDate`, `maintenanceExpiryDate` ; pour les abonnements, `billingModel`, `billingCycle`, `autoRenew` ; champs de coût `unitPrice`, `annualCost` |
| `entitlementSeats` | Attributions de licences | `entitlementId`, `holderType` (personne ou équipement), `holderId`, `account`, dates d’attribution et de libération |

**Documents métier**

| Table | Contenu | Principaux champs |
| --- | --- | --- |
| `purchaseOrders` | Bons de commande | `orderNo`, `reason`, `ownerId` (responsable), `departmentId`, `vendorId`, `neededBy`, `expectedAt` ; `status` : `draft` brouillon, `pendingApproval` en attente de validation, `approved` validé, `rejected` refusé, `ordered` commandé, `partiallyReceived` partiellement réceptionné, `completed` terminé, `cancelled` annulé ; champ de coût `estimatedTotal` |
| `purchaseOrderLines`, `purchaseReceipts` | Lignes de commande et réceptions | Pour les lignes : `itemType`, `modelId` ou `softwareProductId`, `quantity`, `receivedQuantity`, champ de coût `unitPrice` ; les équipements, stocks ou licences créés par chaque livraison |
| `approvals` | Validations des bons de commande et des mises au rebut. Le plugin Approvals les exécute et chaque résultat est également enregistré dans cette table | `subjectType`, `subjectId`, `amount`, `approverIds`, `status` : `pending`, `approved`, `rejected`, `withdrawn` ; `comment` |
| `repairs` | Réparations | `repairNo`, `deviceId`, `method`, `vendorId`, `faultCategory`, `faultDescription`, `result` : `inProgress`, `repaired`, `unrepairable`, `replaced`, `cancelled`, `scrapped` ; devis et suggestion réparer ou remplacer ; champs de coût `cost`, `quoteAmount` |
| `auditTasks`, `auditItems` | Tâches d’audit et résultat pour chaque équipement | Pour les tâches : `scope`, `executorIds`, `status` ; pour les éléments : emplacement, utilisateur et statut dans le registre des actifs et constatés sur le terrain, `result` et `resolution` |
| `disposals`, `disposalDevices` | Mises au rebut et équipements concernés | `disposalNo`, `method`, `reason`, `status` : `draft`, `pendingApproval`, `approved`, `rejected`, `executed` ; bénéficiaire, méthode d’effacement des données ; champs de coût `bookValueTotal`, `proceeds`, `expenses` |

**Historique des fiches et pièces jointes**

| Table | Contenu |
| --- | --- |
| `historyEvents` | Historique : chaque opération et commentaire, avec sa source (import, tâche planifiée, synchronisation MDM, suggestion IA, proposition d’Asset Steward) |
| `changeLogs` | Modifications au niveau des champs : anciennes et nouvelles valeurs |
| `allocations` | Chaque période d’attribution, de prêt, de transfert ou de restitution |
| `attachmentLinks`, `itamFiles` | Liens entre pièces jointes et fiches, ainsi que métadonnées des fichiers ; le contenu des fichiers est stocké par le plugin File |
| `reminders` | Les rappels « Needs attention » du **Workbench**, recalculés par la maintenance quotidienne |

**Autres tables**

| Table | Contenu |
| --- | --- |
| `itamSettings` | Paramètres sous forme de paires clé-valeur : paramètres métier, consignes métier, interrupteurs des agents |
| `numberSequences` | Compteur courant de chaque type de numérotation |
| `managedDevices`, `deviceSyncRuns` | Fiches d’équipements remontées par les plateformes MDM (liées aux équipements du registre des actifs) et historique de chaque synchronisation |
| `deviceSyncConnections`, `deviceSyncDismissals`, `deviceSyncExemptions` | Connexions MDM enregistrées sur la page (secrets chiffrés), écarts ignorés et équipements exclus de la gestion MDM |
| `itamAgentRuns` | Chaque exécution des agents en arrière-plan et sa suggestion |
| `itamPlans`, `itamPlanSteps` | Plans proposés par Asset Steward et MDM difference follow-up en attente de confirmation humaine, ainsi que leurs étapes |
| `receiptRuns`, `onboardingRuns` | Chaque lecture effectuée pour la réception depuis des bons de livraison, et chaque exécution de sélection d’équipement pour un nouveau collaborateur |
| `demoRecords` | Fiches créées par les données de démonstration, utilisées pour les supprimer lors d’une réinitialisation |

Les utilisateurs, rôles, conversations, skills, services de modèles, flux de validation, notifications, paramètres de tableau, tâches planifiées et transitions de cycle de vie sont stockés et gérés par les plugins NocoBase et ne figurent pas dans les tables ci-dessus.

<span id="change-the-data-model"></span>
## Modifier le modèle de données

**Vérifiez d’abord si les champs étendus suffisent** : si vous souhaitez simplement enregistrer quelques informations supplémentaires sur un type d’actif — par exemple la mémoire et le disque d’un ordinateur portable — modifiez les **Extended fields** de cette catégorie dans **Reference data › Categories** ; aucun code n’est nécessaire. Les types de champs disponibles sont Text, Number, Date, Select et Yes / no, et un champ peut être obligatoire. Un champ contenant déjà des valeurs peut uniquement être masqué, pas supprimé.

Lorsqu’une modification du code est nécessaire, toute évolution du modèle de données commence par une migration de base de données :

- **Les migrations ne doivent pas être modifiées** : une migration fusionnée fait partie de l’historique, et toute correction doit passer par une nouvelle migration. Une migration doit être autonome, déclarer explicitement chaque champ et index ainsi que le `down` correspondant ; le `name` exporté doit correspondre au nom du fichier.
- **Exécuter les migrations** : lancez `pnpm nocobase db apply` ou redémarrez `pnpm dev`. Tant qu’une migration n’est pas fusionnée, vous pouvez la rejouer avec `pnpm nocobase db redo`.
- **Ne modifiez pas les fichiers générés** : `database/main/collections/` est généré à partir des migrations.
- **Tests** : testez le `up` et le `down` d’une migration sur une vraie base de données.

Pour savoir comment rédiger des migrations, consultez [Créer des tables et initialiser les données](../../core/developing-apps/data-models-and-migrations.md).

**Ajouter un champ**, en prenant comme exemple un nouveau champ sur les équipements :

1. **Rédiger la migration** : créez un fichier dans `database/main/migrations/` en respectant la convention de nommage existante ; ajoutez le champ avec `builder.alterCollection('devices', ...)` et supprimez-le dans `down`.
2. **Autorisation** : ajoutez le champ dans `fields` pour cette table dans `server/providers/itam/collections.ts` ; s’il s’agit d’un prix ou d’une donnée analogue, ajoutez-le aussi aux champs de coût. Les autorisations de rôle enregistrées listant explicitement leurs champs, enregistrez-le également dans `ADDED_FIELDS` dans `server/providers/itam/reconcile-grants.ts`, faute de quoi les rôles des instances existantes ne verront pas le nouveau champ.
3. **API** : acceptez le champ dans la validation API sous `server/routes/itam/` (pour les équipements, `device-schemas.ts`) et dans le service correspondant.
4. **Pages** : ajoutez-le aux définitions de champs dans `client/lib/itam/` ainsi qu’au formulaire, à la liste et à la page de détail des pages concernées.
5. **Textes** : ajoutez le libellé du champ aux 12 fichiers de langue dans `client/locales/`.
6. **Import** (facultatif) : pour prendre en charge l’import CSV, ajoutez le champ dans `IMPORT_SPECS` dans `server/providers/itam/imports.ts`.
7. **Tests** : testez l’API en étant connecté, déconnecté et sans permission.

> [!NOTE]
> Lorsque vous supprimez ou renommez un champ, rédigez également une migration qui met à jour les autorisations de rôle enregistrées. Le plugin d’autorisation vérifie chaque autorisation enregistrée au démarrage, et l’application ne peut pas démarrer si une autorisation fait référence à un champ inexistant.

**Modifier les statuts et les transitions** : les cycles de vie sont définis dans `server/lifecycles/`. Les fiches existantes font référence à la version 1 d’une définition ; ne la modifiez donc pas. Pour changer des statuts, des transitions ou des conditions, ajoutez une nouvelle version et faites en sorte que les nouvelles fiches l’utilisent.

**Ajouter une table** : rédigez une migration créant la table, écrivez un service dans `server/providers/itam/` pour la lire et y écrire, puis ajoutez des API dans `server/routes/itam/` effectuant leurs propres contrôles d’authentification et de permissions. S’il s’agit d’un nouveau type d’objet métier, ajoutez-le également dans `collections.ts` (à partir duquel la page de gestion des rôles liste les opérations accordables) ainsi que dans tous les fichiers de langue. Ce type de modification touche de nombreux fichiers : nous vous recommandons de le confier à un agent de code en lui demandant de suivre un objet existant comme modèle et de s’appuyer sur `AGENTS.md` pour n’oublier aucun élément.
