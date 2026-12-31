---
title: Configuration des validations
description: "Configurer les validations NocoBase 3 : informations générales, champs de formulaire, conception du flux, personnalisation avancée, gestion des versions avec Git et notifications."
---

Nous recommandons de recourir d'abord à un Agent pour bâtir vos circuits de validation et rédiger les logiques complexes. Le concepteur de flux le complète par une vue visuelle immédiate et des réglages ciblés rapides :

- **Vérifier l'ensemble d'un coup d'œil** : contrôlez les branches conditionnelles, les matrices de permissions de champs et les événements directement depuis le diagramme et les vues structurées.
- **Effectuer des ajustements locaux déterministes plus vite** : renommer une validation, remplacer un intervenant, modifier la permission d'un champ, retoucher un texte de notification ou téléverser un modèle d'impression Word est souvent plus rapide et plus prévisible dans l'interface que par conversation.
- **Prévisualiser et simuler instantanément** : vérifiez les intervenants résolus pour n'importe quel demandeur, simulez les parcours de soumission et lancez les tests automatisés avant la mise en production.

Le concepteur de flux est fourni par l'édition Pro ; voir [Installer Pro](quickstart.md#installer-pro-facultatif).

Dans l'onglet **Flows** de **System settings › Approvals**, cliquez sur une validation pour ouvrir le concepteur, ou sur **New approval** pour partir de zéro. Les modifications sont enregistrées automatiquement dans la version affichée en en-tête. L'édition requiert un navigateur de bureau ; les navigateurs mobiles sont en lecture seule.

## Informations générales

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

- **Nom, icône et catégorie** : modifiables directement en haut de la page.
- **Point d'entrée d'initiation (Start entry)** : rédigez la description d'initiation et définissez qui peut soumettre la demande.
- **Affichage de la demande (Request display)** : configurez le modèle de titre, le format du **numéro de document (Document number)** et les champs de résumé. Les numéros de document combinent librement des éléments de date (`{{YYYY}}`, `{{YY}}`, `{{MM}}`, `{{DD}}` avec les séparateurs de votre choix) et un compteur séquentiel (tel que `{{0000}}`), repartent automatiquement à zéro selon la plus petite unité de date et offrent un aperçu en direct ; attribués lors de la première soumission, ils apparaissent dans les listes, détails, impressions, exports, notifications et recherches (laissez vide pour afficher les ID de demande). Les champs masqués pour une étape n'apparaissent pas dans son résumé.
- **Impression (Print)** : ajoutez les modèles Word (`.docx`) de votre entreprise, insérez des variables pour injecter le contenu de la validation et précisez quand et par qui ils peuvent être imprimés. Les modèles sont enregistrés avec la version ; sans modèle personnalisé, le document standard intégré est utilisé. L'impression du document standard reste opérationnelle même si le plugin Template print n'est ni installé ni enregistré.

![L'onglet Basic information, présentant qui peut initier la demande, le modèle de titre, le format du numéro de document et l'aperçu de la liste de tâches](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-basic-20261231.webp)

### Quand pouvez-vous modifier une version ?

| État de la version | Modifiable ? |
| --- | --- |
| Candidate n'ayant jamais reçu de demande | Oui |
| Active, aucune demande pour l'instant | Directement avec « Publish approval flows » ; sinon dupliquez-la d'abord |
| A déjà reçu une demande | Non (intervenants inclus) ; cliquez d'abord sur **Copy as new version** dans l'en-tête |

Cliquer sur **Copy as new version** ouvre la copie sur la même étape afin de poursuivre l'édition. Les nouvelles demandes ne la suivront qu'après qu'une personne disposant de la permission de publication aura choisi d'[utiliser cette version](config.md#gestion-des-versions).

<span id="basic-information"></span>

## Champs du formulaire

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Cliquez sur **Add field** pour créer les champs un par un, ou sur **Import fields from a business table** pour les copier depuis une table métier. L'importation ne copie que la configuration des champs ; les données des demandes restent stockées séparément.

Pour des informations multilignes, comme des lignes d'achat, utilisez un champ sous-table (subtable). Il permet soit de saisir ligne par ligne, soit de sélectionner des enregistrements existants d'une table métier. Prévisualisez et testez le formulaire dans la vue **Start form** à côté de la liste.

![La liste des champs dans l'onglet Form fields, accompagnée de la vue Start form pour prévisualiser et tester le formulaire](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-form-fields-20261225.webp)

## Conception du flux

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Dans le diagramme du flux, cliquez sur **＋** entre deux étapes pour insérer un nœud, puis cliquez sur un nœud pour ouvrir ses réglages.

![Le diagramme de l'onglet Flow design : vues Diagram, Node list et Events en haut, avec le panneau de réglages du nœud à droite](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261231.webp)

Pour le détail de chaque type de nœud (démarrage, validation, traitement, branche conditionnelle, validation parallèle, copie, sous-flux), des règles d'affectation, modes de vote, actions et permissions de champs, consultez [Types de nœuds](nodes.md).

### Remplacer une personne

Lorsqu'un collaborateur change de poste, les éditions Community et Pro vous permettent toutes deux de cliquer sur **Replace a person** dans la vue **Node list** pour remplacer cet utilisateur par un autre dans tous les nœuds où il est nommément désigné.

- Seule la version actuellement ouverte est modifiée. Les autres versions et les autres validations ne sont pas touchées ; dupliquez d'abord une version déjà utilisée.
- Seules les personnes nommées directement sont remplacées ; les rôles et départements restent inchangés.
- Les demandes en cours restent affectées à leurs intervenants d'origine ; utilisez la [passation de tâches](manage.md#passation-de-tâches) si nécessaire.

### Vue Événements et View changes

La conception de flux propose trois vues — **Diagram**, **Node list** et **Events** — et l'édition Community inclut également la vue **Events** en lecture seule :

- **Events** : liste ce que la validation exécute automatiquement à chaque moment et quelles tables sont lues ou écrites. Activez **Defined only** pour masquer les moments inutilisés. En édition Pro, cliquez sur **Ask the Agent to change it** pour modifier le code des événements ; voir [Développement › Événements](../../../develop/app/approvals/hooks.md) pour les moments et les points de contrôle.
- **View changes** : remplace l'ancienne vue Code autonome en réunissant les différences entre versions, les diffs de code et tous les fichiers du paquet dans une unique boîte de dialogue **View changes** (accessible depuis **More actions** dans l'en-tête, **Version history**, les badges de nœud modifié sur le diagramme ou la boîte de confirmation d'activation). Elle propose les onglets **Changes**, **Code changes** et **All files** (ou **View source** ouvrant directement **All files** lorsqu'il n'y a pas de base de comparaison). Les fichiers sources sont en lecture seule ; demandez à un Agent en ligne ou local de les modifier. Voir [Structure d'un paquet de validation](../../../develop/app/approvals/definition.md) pour le rôle de chaque fichier.

![La vue Events, répertoriant les actions automatiques par événement avec leurs déclencheurs et les tables lues ou écrites](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-events-20261225.webp)

## Personnalisation avancée

### Pages de nœud personnalisées

Pour disposer des colonnes, des groupes ou des aides dynamiques, cliquez sur **Customize the interface with the Agent** dans l'onglet **Interface** du nœud, ou demandez à un Agent local de la maintenir. Pour les permissions, les aperçus et les limites, consultez [Limites et repli des pages de formulaire personnalisées](../../../develop/app/approvals/form-pages.md) (pour la configuration de l'hôte et les API développeur, voir [Développement de pages de formulaire personnalisées](../../../develop/app/approvals/form-pages.md)).

En cas d'erreur de chargement d'une page personnalisée, le formulaire standard prend automatiquement le relais afin que les intervenants puissent toujours finaliser la validation.

<span id="notification-overrides"></span>

### Événements et extensions de code

Lorsque les formulaires standard, actions intégrées ou notifications par défaut ne suffisent pas, les applications et plugins peuvent étendre les validations par le code :

- **Événements** : valider des règles métier, mettre à jour des tables ou synchroniser des systèmes externes, voir [Développement › Événements](../../../develop/app/approvals/hooks.md).
- **Pages de formulaire personnalisées (Pro+)** : concevoir la mise en page par étape avec React et `@nocobase/approval-ui`, voir [Développement › Pages de formulaire personnalisées](../../../develop/app/approvals/form-pages.md).
- **Actions, notifications, nœuds personnalisés et contrôle programmatique** : voir [Développement › Développement d'extensions](../../../develop/app/approvals/extensions.md).

## Gestion des versions

NocoBase 3 regroupe dans une version autonome l'ensemble des éléments d'une validation : champs du formulaire, permissions des nœuds, diagramme de flux, règles d'affectation des intervenants, surcharges de notifications et événements.

Lorsque vous modifiez une validation, les changements s'enregistrent dans une nouvelle version sans perturber la version active, et un administrateur contrôle puis décide de l'activer. Les demandes déjà initiées se terminent selon leur version d'origine.

<span id="version-states"></span>

### États d'une version

Une validation peut comporter plusieurs versions :

| État | Signification |
| --- | --- |
| Current (Active) | Les nouvelles demandes suivent cette version ; une seule est active à la fois |
| Candidate | Prête, pas encore activée comme version active |
| Used (Utilisée) | A déjà reçu des demandes ; non modifiable, mais peut toujours être réactivée |

Dès qu'une version a reçu une demande, elle passe en lecture seule, intervenants inclus. Les demandes en cours s'achèvent selon ses règles, et celles des demandes terminées restent consultables à tout moment. Pour faire évoluer le flux :

- **Pro** : cliquez sur **Copy as new version** dans l'en-tête et modifiez le flux ou les intervenants sur la copie.
- **Community** : demandez à un Agent local de modifier les règles de flux dans le dépôt puis livrez à nouveau ; si vous avez uniquement besoin de modifier les intervenants de cet environnement, cliquez sur **Copy as new version** sur la page de version (ou exécutez `approvals versions copy`) et mettez à jour les intervenants sur la copie.

![Historique des versions : la V2 est un brouillon en attente d'activation avec les actions comparer, dupliquer, exporter, utiliser ou supprimer, et la V1 est la version active](https://static-docs.nocobase.com/v3/manual/foundation/approvals/version-history-20261225.webp)

<span id="enable-an-approval"></span>

### Activer une validation

**Enable** détermine si les utilisateurs peuvent initier la validation. **Use this version** détermine quelle version suivent les nouvelles demandes. Les deux commandes sont indépendantes.

- Sur une validation nouvellement créée, la V1 est déjà la version active. Vérifiez-la puis cliquez sur **Enable** dans l'en-tête pour permettre aux utilisateurs de la démarrer. En édition Pro, vous pouvez effectuer les deux en une fois en cochant **Also enable this approval flow** lors de la confirmation d'utilisation de la V1.
- Désactiver une validation empêche uniquement de nouvelles soumissions ; les demandes déjà en cours poursuivent leur parcours jusqu'à leur terme.

![La boîte de confirmation Pro lors de la première activation de la V1, avec l'option Also enable this approval flow cochée](https://static-docs.nocobase.com/v3/manual/foundation/approvals/enable-version-20261225.webp)

### Vérifier avant la mise en ligne

Avant d'activer une nouvelle version, assurez-vous qu'elle répond exactement à votre besoin :

- **Community** : demandez à un Agent local de vérifier la validation et d'exécuter les tests automatisés, puis relisez le diff et les résultats qu'il rapporte.
- **Pro** : suivez ces trois vérifications dans le concepteur.

1. **Simuler** : saisissez des données types pour contrôler les étapes traversées et les intervenants résolus. Aucune demande n'est créée.
2. **Exécuter les tests** : ouvrez **More actions › Test results**, cliquez sur **Run tests** et vérifiez qu'aucun test n'échoue.
3. **Consulter les changements (View changes)** : ouvrez **View changes** depuis **More actions** dans l'en-tête ou depuis **Version history** pour examiner **Changes**, **Code changes** et **All files** sur les règles de flux, les permissions de champs, les intervenants, les accès aux données et les notifications.

![La boîte de dialogue View changes : examen centralisé de Changes, Code changes et All files entre la V2 et la V1 active](https://static-docs.nocobase.com/v3/manual/foundation/approvals/compare-versions-20261231.webp)

Une fois tout vérifié, cliquez sur **Use this version**.

<span id="switch-and-roll-back"></span>

### Basculer et revenir en arrière

Changer de version ou revenir à une version précédente suit exactement la même procédure. Cette opération exige la permission « Publish approval flows » et ne peut pas être exécutée par un Agent :

1. Ouvrez l'**historique des versions (Version history)** de la validation et repérez la version candidate ou antérieure souhaitée.
2. Vérifiez les modifications, les intervenants et les résultats des tests.
3. Cliquez sur **Use this version** et confirmez.

Les demandes initiées à partir de cet instant suivent cette version. Un formulaire d'initiation déjà ouvert n'en tient compte qu'après actualisation.

Avant confirmation, l'édition Pro affiche une boîte de dialogue rationalisée récapitulant les risques (y compris les validations parentes qui lancent cette validation en tant que sous-flux ainsi que les écritures de données ajoutées), le dernier résultat des tests et un résumé compact des changements, avec **View all changes** pour ouvrir la boîte de comparaison complète :

![La boîte de confirmation Pro après un clic sur Use this version, affichant l'avis de référence de sous-flux, l'état des tests, le résumé des changements et le lien View all changes](https://static-docs.nocobase.com/v3/manual/foundation/approvals/use-version-20261231.webp)

En édition Community, une version antérieure qui lit ou écrit des données métier peut signaler qu'elle doit être recompilée. Indiquez alors à un Agent local :

```prompt
Restaure la validation de note de frais au contenu de la V1, vérifie-la et recompile-la. Je souhaite réutiliser cette version.
```

Une fois la version redéployée, activez-la dans l'historique des versions.

### Supprimer des versions

- Vous pouvez supprimer les versions candidates qui n'ont jamais été utilisées, mais ni la version active ni une version ayant déjà reçu des demandes.
- Supprimer une version candidate issue d'un déploiement revient à écarter cette livraison : elle ne réapparaîtra pas au redémarrage suivant. Pour la récupérer, demandez à l'Agent d'appliquer un changement et de livrer à nouveau.
- Vous pouvez aussi supprimer une validation entière tant qu'elle n'a reçu aucune demande. Si elle figure encore dans le dépôt, le démarrage suivant la réimportera : pensez à demander à l'Agent de la retirer aussi du dépôt.

<span id="git-delivery"></span>

### Livraison via Git

Les validations résident dans le même dépôt que le reste de l'application et sont déployées avec elle. Le processus est identique en Community et en Pro :

1. **Modifier** : un Agent local met à jour la validation, puis la vérifie et la teste.
2. **Fusionner** : relisez le diff et les résultats des tests, puis commitez et fusionnez.
3. **Déployer** : au démarrage de l'application, une validation modifiée arrive sous forme de version candidate, et une validation toute neuve devient V1.
4. **Activer** : un administrateur vérifie le résultat dans l'environnement cible, puis active la version candidate ou la nouvelle validation.

La livraison respecte trois règles :

- **Tout arrive en tant que version candidate** : le déploiement crée uniquement des versions candidates et ne remplace jamais la version active. Une validation inchangée ne crée aucune nouvelle version.
- **Les intervenants sont propres à chaque environnement** : le flux est livré avec le code, mais les intervenants sont configurés dans chaque environnement.
- **Les modifications en ligne reviennent d'abord dans le dépôt** : synchronisez dans Git toute validation modifiée depuis le concepteur avant la livraison suivante.

**Règles d'importation au démarrage**

L'exécution de `pnpm build` revérifie et empaquette automatiquement toutes les validations — vous n'avez pas besoin de lancer les commandes d'ingénierie manuellement (pour les commandes de build et de vérification, voir [Développement › Commandes locales et vérification de build](../../../develop/app/approvals/cli.md#commandes-dingénierie-locales-et-vérification-de-build)). À chaque démarrage, l'application contrôle automatiquement toutes les validations présentes dans le répertoire de déploiement :

- **Nouvelle validation** : importée en V1 et définie comme version active, tout en restant désactivée.
- **Livraison modifiée** : crée une nouvelle version candidate (ou réutilise une candidate identique) sans modifier la version active.
- **Livraison inchangée** : ignorée ; les modifications limitées au SHA de commit ou aux tests ne créent pas de nouvelle version.
- **Validation en erreur** : consignée au démarrage tout en laissant intacte la version active et en poursuivant l'import des autres validations.

Supprimer une version candidate livrée écarte cette livraison afin que les redémarrages suivants ne la recréent pas. Pro affiche les résultats d'import sous **Git deliveries** ; en Community, consultez les journaux de démarrage ou exécutez `nocobase-app approvals versions list <key> --json`.

**Consulter les livraisons**

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Dépliez **Git deliveries** dans **Version history** pour consulter la date, le commit et la version générée à chaque déploiement. Si aucune version n'a été créée, la raison est précisée.

![Historique des versions avec Git deliveries déplié : les versions candidates importées en haut, la V3 en attente d'activation et la V2 active ci-dessous](https://static-docs.nocobase.com/v3/manual/foundation/approvals/git-deliveries-20261225.webp)

<span id="handlers-in-several-environments"></span>
**Intervenants dans plusieurs environnements**

Le flux est déployé avec l'application, mais les intervenants sont choisis dans chaque environnement : par exemple, des comptes de test valident en préproduction et le vrai responsable valide en production.

- **Privilégiez les rôles** : lorsqu'une personne arrive ou change de poste, il suffit de mettre à jour les membres du rôle sans toucher au flux.
- **Surcharger les intervenants par environnement sur n'importe quelle étape** : les utilisateurs précis (**Specific users**) et les départements choisis par nom dans le concepteur sont enregistrés par environnement uniquement et omis des exports. En édition Community comme en Pro, une personne disposant de « Configure approval participants » peut remplacer les intervenants par défaut de n'importe quelle étape (démarrage, validation, traitement ou copie) pour l'environnement actif ; l'étape affiche alors **Modified in this environment** et propose **Restore default**. Vous pouvez également mettre à jour les versions non utilisées depuis un terminal via l'[App CLI](../cli-and-mcp.md).
- **Ne placez pas de vrais utilisateurs dans le dépôt** : ne placez que des comptes de test dans `env.json` (utilisez des identifiants de test clairement distincts des vrais comptes de production afin qu'ils ne correspondent jamais par erreur).

Les personnes déjà désignées en ligne sont conservées ; une nouvelle livraison ne renseigne que les étapes restées vides. Une version à laquelle il manque un intervenant ne peut pas être activée. Avant d'activer une version livrée, contrôlez ses intervenants :

- **Pro (ou un Agent connecté à l'App CLI)** : demandez à l'Agent d'effectuer un contrôle en lecture seule pour détecter les comptes manquants ou désactivés :

  ```prompt
  Vérifie la version candidate de la validation d'achat d'équipement. Manque-t-il un intervenant à une étape, ou une étape pointe-t-elle vers un compte erroné ou désactivé ? Fais uniquement la vérification, ne modifie rien, et liste ce que je dois corriger.
  ```

- **Community via l'App CLI** : connectez-vous à `nocobase-app` pour l'environnement cible, recherchez les ID utilisateur, inspectez la `revision` de la version et les étapes manquantes (vérifiez également `unknownUsers` dans les journaux de démarrage), puis affectez les intervenants :

  ```bash
  nocobase-app approvals people list --q mike
  nocobase-app approvals versions get expense-claim 2 --json
  nocobase-app approvals versions env set expense-claim 2 --revision 0 --nodes '{"mgr":{"users":["<ID utilisateur>"]}}'
  ```

**Synchroniser les modifications en ligne**

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Les ajustements effectués dans le concepteur ne sont pas réécrits automatiquement dans le dépôt. Activer telle quelle la version candidate du déploiement suivant écraserait vos changements en ligne : rapatriez-les d'abord dans le dépôt.

**Depuis la production**

1. En production, ouvrez la version active et cliquez sur **More actions › Export package** pour télécharger une archive ZIP.
2. Placez cette archive dans le répertoire source de l'application et envoyez à un Agent local :

   ```prompt
   Voici la validation de note de frais exportée depuis la production. Compare-la avec la version du dépôt et fusionne les modifications faites en ligne, sans rapatrier de vrais utilisateurs. Vérifie ensuite le flux, lance les tests, et indique-moi où les deux versions différaient et comment tu as résolu les conflits éventuels.
   ```

3. Relisez le diff, fusionnez et déployez, puis activez la nouvelle version candidate en production.

Il est déconseillé de connecter directement un environnement de développement à la base de données de production pour fusionner des changements.

**Depuis une base de développement locale**

Si un flux a été modifié dans le concepteur de votre application locale, demandez à un Agent local :

```prompt
J'ai modifié la validation de note de frais dans le concepteur de mon application locale. Synchronise la version active vers le dépôt sans perdre les changements déjà présents dans le dépôt.
```

L'Agent utilise `sync pull` en arrière-plan pour rapatrier la version dans le dépôt et `sync push` pour réécrire les modifications du dépôt dans la base de développement locale — vous n'avez pas besoin d'exécuter ces commandes manuellement. Si les deux côtés ont évolué, l'Agent liste les conflits afin que votre équipe tranche ce qu'il faut conserver. Pour les commandes de synchronisation manuelles, consultez [Développement › Synchroniser les fichiers locaux avec une version](../../../develop/app/approvals/cli.md#synchroniser-les-fichiers-locaux-avec-une-version).

## Notifications

Les éditions Community et Pro utilisent toutes deux les notifications par défaut de l'application, modifiables par langue dans le groupe **Approvals** de **System settings › Notifications › Notification templates** (avec un modèle par défaut partagé entre canaux et des surcharges facultatives par canal). Les modifications prennent effet immédiatement pour tous les envois ultérieurs, y compris pour les demandes en cours ; le bouton **Restore built-in text** rétablit le texte d'origine.

- **Canaux** : les paramètres par défaut suivent automatiquement tous les canaux de notification activés dans l'application capables d'atteindre des utilisateurs individuels (à l'exclusion des robots limités aux groupes), de manière uniforme sur tous les événements de validation, copies incluses.
- **Surcharges par flux et par nœud (Pro)** : gérez à la fois les surcharges de canaux et de textes au niveau de la validation et au niveau des nœuds dans l'onglet **Notifications** du concepteur, les règles de nœud prévalant sur celles de la validation. L'édition Community affiche en lecture seule les canaux par défaut de l'application et les événements actifs dans l'onglet **Notifications** de la version.

### Événements de notification intégrés

| Notification (clé d'événement) | Moment d'envoi | Destinataires | Surcharge par nœud (Pro) |
| --- | --- | --- | --- |
| New task (`todo`) | Une tâche devient traitable, y compris signataire séquentiel suivant, transfert ou assignation | Intervenant de la tâche | Approbation, Traitement |
| Reminder (`urge`, Pro) | Une relance est enregistrée | Intervenant relancé | Approbation, Traitement |
| Missing assignee (`unassigned`, Pro) | Aucun intervenant trouvé et le flux transmet aux administrateurs | Administrateurs de validation | Approbation, Traitement |
| Copy (`cc`) | Un nœud de copie diffuse les copies | Destinataires en copie | Copie |
| Approved (`approved`) | Demande approuvée | Demandeur | — |
| Rejected (`rejected`) | Demande rejetée | Demandeur | — |
| Returned for changes (`returned`) | Demande renvoyée au demandeur pour correction | Demandeur | — |
| Terminated (`terminated`) | Demande interrompue par un administrateur | Demandeur | — |

- Les retraits et annulations initiés par le demandeur n'envoient aucune notification de résultat.
- Pour ajouter des événements de notification personnalisés (tels que des rappels d'échéance ou des notifications d'actions personnalisées), consultez [Développement › Enregistrer des événements de notification personnalisés](../../../develop/app/approvals/extensions.md#événements-de-notification-personnalisés).

### Variables de modèle et visibilité des champs

Les titres et corps de notification acceptent des variables dynamiques :

- **Métadonnées de la demande et de l'étape** : `{{document.title}}`, `{{document.documentNo}}` (revient à `#<ID>` si aucun format de numérotation n'est défini), `{{approval.name}}`, `{{node.name}}`, `{{action.comment}}`, `{{document.url}}` et `{{actor.nickname}}`.
- **Champs du formulaire** : `{{values.<field>}}`, restreints aux champs visibles par le destinataire à cette étape ; les champs masqués au destinataire n'apparaissent jamais dans la notification.
- **Localisation et clés de traduction** : chaque destinataire reçoit le modèle dans sa langue préférée (enregistrée séparément pour chaque langue) ; conservez les clés de traduction existantes lors du renommage ou du déplacement de nœuds afin que les surcharges de nœud restent rattachées.

### Surcharges de notifications par flux et par nœud

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Toutes les surcharges de notification au niveau de la validation et au niveau des nœuds sont gérées dans l'onglet principal **Notifications** du concepteur (le panneau latéral d'un nœud ne dispose plus d'un onglet Notifications distinct ; à la place, le bas de son onglet **Settings** affiche un résumé compact **Notification settings** qui ouvre directement le tiroir de la règle correspondante) :

- **Canaux d'envoi** : une carte de politique à trois choix permet de sélectionner **Use application defaults**, **Specify channels for this approval** ou **Turn off all notifications** (tout en conservant les règles enregistrées en vue d'une réactivation ultérieure). Juste en dessous, les pastilles des événements actifs permettent de prévisualiser le texte global par défaut ou de créer une règle personnalisée en un clic.
- **Règles personnalisées (Custom rules)** : un tableau synthétique regroupe au même endroit toutes les surcharges de la validation et des nœuds. L'édition d'une règle ouvre un tiroir latéral droit dans lequel les canaux (suivre la validation / spécifier des canaux / ne pas envoyer) et le texte du message se configurent indépendamment — par défaut sur le texte **Shared (all channels)**, avec des onglets facultatifs par canal (tel que **Email**) et un aperçu en direct du canal en bas (l'e-mail ajoute automatiquement le lien de la demande lorsqu'il hérite d'un texte partagé ne contenant pas `{{document.url}}`). Enregistrez chaque langue séparément.

![L'onglet Notifications : carte de politique de canaux d'envoi et pastilles d'événements actifs en haut, avec le tableau unifié Custom rules pour les surcharges de la validation et des nœuds en dessous](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-notifications-20261231.webp)

![Le tiroir de règle de notification personnalisée : configuration des canaux d'envoi, du texte partagé ou par canal et aperçu en direct du canal](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-notification-drawer-20261231.webp)
