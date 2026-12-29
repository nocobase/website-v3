---
title: Concepteur de flux
minimumEdition: professional
description: Configurez les formulaires, nœuds de flux, intervenants, permissions de champs et notifications dans le concepteur de validation, vérifiez et simulez avant mise en ligne, et identifiez ce qu'il vaut mieux confier à un Agent.
---

Nous recommandons de recourir d'abord à un Agent pour bâtir vos circuits de validation et rédiger les logiques complexes. Le concepteur de flux le complète par une vue visuelle immédiate et des réglages ciblés rapides :

- **Vérifier l'ensemble d'un coup d'œil** : contrôlez les branches conditionnelles, les matrices de permissions de champs et les hooks d'événements directement depuis le diagramme et les vues structurées.
- **Effectuer des ajustements locaux déterministes plus vite** : renommer une validation, remplacer un intervenant, modifier la permission d'un champ, retoucher un texte de notification ou téléverser un modèle d'impression Word est souvent plus rapide et plus prévisible dans l'interface que par conversation.
- **Prévisualiser et simuler instantanément** : vérifiez les intervenants résolus pour n'importe quel demandeur, simulez les parcours de soumission et lancez les tests automatisés avant la mise en production.

Le concepteur de flux est fourni par l'édition Pro ; voir [Installer Pro](quickstart.md#installer-pro-facultatif).

Dans l'onglet **Flows** de **System settings › Approvals**, cliquez sur une validation pour ouvrir le concepteur, ou sur **New approval** pour partir de zéro. Les modifications sont enregistrées automatiquement dans la version affichée en en-tête. L'édition requiert un navigateur de bureau ; les navigateurs mobiles sont en lecture seule.

## Quand pouvez-vous modifier une version ?

| État de la version | Modifiable ? |
| --- | --- |
| N'a jamais reçu de demande | Oui |
| Active, aucune demande pour l'instant | Oui, à partir de la prochaine demande |
| A déjà reçu une demande | Non, dupliquez-la d'abord |

Cliquez sur **Copy as new version** et modifiez la copie. Les nouvelles demandes ne la suivront qu'après qu'un administrateur aura choisi d'[utiliser cette version](versions.md#basculer-et-revenir-en-arrière).

<span id="basic-information"></span>
## Informations générales

- **Nom, icône et catégorie** : modifiables directement en haut de la page.
- **Point d'entrée d'initiation (Start entry)** : rédigez la description d'initiation et définissez qui peut soumettre la demande.
- **Affichage de la demande (Request display)** : configurez le titre et les champs de résumé. Les champs masqués pour une étape n'apparaissent pas dans son résumé.
- **Impression (Print)** : ajoutez les modèles Word (`.docx`) de votre entreprise, insérez des variables pour injecter le contenu de la validation et précisez quand et par qui ils peuvent être imprimés. Les modèles sont enregistrés avec la version ; sans modèle personnalisé, le document standard intégré est utilisé.

![L'onglet Basic information, présentant le point d'entrée d'initiation et l'affichage de la demande](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-basic-20261225.webp)

## Champs du formulaire

Cliquez sur **Add field** pour créer les champs un par un, ou sur **Import fields from a business table** pour les copier depuis une table métier. L'importation ne copie que la configuration des champs ; les données des demandes restent stockées séparément.

Pour des informations multilignes, comme des lignes d'achat, utilisez un champ sous-table (subtable). Il permet soit de saisir ligne par ligne, soit de sélectionner des enregistrements existants d'une table métier. Prévisualisez et testez le formulaire dans la vue **Start form** à côté de la liste.

![La liste des champs dans l'onglet Form fields, accompagnée de la vue Start form pour prévisualiser et tester le formulaire](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-form-fields-20261225.webp)

## Canevas du flux

Dans le diagramme du flux, cliquez sur **＋** entre deux étapes pour insérer un nœud, puis cliquez sur un nœud pour ouvrir ses réglages.

![Le diagramme de l'onglet Flow design : une revue responsable et une revue finance selon le montant, avec les paramètres du nœud de départ à droite](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261225.webp)

### Types de nœuds

| Nœud | Rôle |
| --- | --- |
| Start | Soumettre la demande |
| Approval | Approuver, rejeter ou renvoyer |
| Handling | Renseigner des informations et poursuivre |
| Condition branch | Suivre des étapes différentes selon des conditions |
| Copy | Informer des destinataires en copie |

- Les branches sont évaluées de gauche à droite et la première condition remplie est suivie. Si aucune ne correspond, la branche par défaut s'applique.
- Le nœud **Start** règle également les brouillons, le retrait, la fusion des validations répétées ainsi que le comportement lorsqu'un intervenant est vacant (**When no assignee is found** dans l'interface) ou correspond au demandeur lui-même.

<span id="handler-rules"></span>
### Règles d'affectation des intervenants

Sur un nœud d'approbation ou de traitement, cliquez sur **Add people**. Plusieurs règles peuvent être combinées.

| Groupe | Option | Qui traite l'étape |
| --- | --- | --- |
| Lié au demandeur | Superiors | Supérieur hiérarchique direct, ou à N niveaux au-dessus |
| Lié au demandeur | Department leaders | Responsable du département du demandeur, ou N niveaux au-dessus |
| Lié au demandeur | Department members | Membres du département du demandeur, ou N niveaux au-dessus |
| Personnes précises | Users with a role | Toute personne détenant le rôle au moment de la demande |
| Personnes précises | Specific users | Personnes nommément choisies, dans cet environnement uniquement |
| Personnes précises | Leaders or members of specific departments | Responsables ou membres des départements choisis |
| Issu du formulaire | User field | La personne sélectionnée par le demandeur |

- Lorsqu'un département n'a pas de responsable, le réglage **When nobody leads it** indique s'il faut remonter au niveau supérieur (**Look further up**) ou considérer le poste vacant (**Treat as vacant**). Si le demandeur est lui-même responsable de son département, le responsable du département supérieur prend le relais.
- La sélection par département ou supérieur requiert le plugin départements ainsi qu'un département principal pour le demandeur. L'option **Direct superiors first** nécessite en plus la fonctionnalité de supérieurs directs de l'édition Enterprise.
- Cliquez sur **Preview users** et sélectionnez une personne dans **Preview as if started by** pour voir qui traiterait sa demande et selon quelle règle.

![Paramètres du nœud de revue responsable : menu Add people ouvert avec ses trois groupes d'options, à côté de Preview users](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-assignee-20261225.webp)

> [!NOTE]
> Gérez dans le concepteur de l'environnement cible les validations qui désignent les intervenants par département ou supérieur hiérarchique. Les contrôles hors ligne et les builds du dépôt ne chargent pas le plugin départements et les identifiants de département diffèrent selon les environnements, si bien que ces règles ne peuvent pas être compilées avec le dépôt de l'application ; voir [Isolation des flux et des intervenants par environnement](reference/files.md#isolation-des-flux-et-des-intervenants-par-environnement).

<span id="replace-a-person"></span>
### Remplacer une personne

Lorsqu'un collaborateur change de poste, cliquez sur **Replace a person** dans la vue **Node list** pour remplacer cet utilisateur par un autre dans tous les nœuds où il est nommément désigné.

- Seule la version actuellement ouverte est modifiée. Les autres versions et les autres validations ne sont pas touchées.
- Seules les personnes nommées directement sont remplacées ; les rôles et départements restent inchangés.
- Les demandes en cours restent affectées à leurs intervenants d'origine ; utilisez la [passation de tâches](manage.md#passation-de-tâches) si nécessaire.

### Modes de validation

Lorsque plusieurs personnes valident conjointement une étape, définissez la règle d'approbation :

| Mode | Condition d'approbation |
| --- | --- |
| Any one | Une seule personne approuve |
| Everyone | Tout le monde approuve, éventuellement dans un ordre défini |
| By ratio or by count | Le pourcentage ou le nombre de voix défini est atteint |

### Actions autorisées et périmètre des personnes

Activez ou désactivez une par une les possibilités de rejeter, renvoyer, transférer, déléguer et ajouter des signataires à cette étape, et indiquez si un commentaire est obligatoire. Si l'application propose des [actions de validation personnalisées](reference/extensions.md#actions-de-validation-personnalisées), activez-les également ici.

Cliquez sur **Set people** pour limiter qui peut recevoir un transfert, être ajouté comme signataire ou reprendre des tâches par réaffectation administrateur et passation de tâches. Vous pouvez définir un périmètre par défaut pour toute la validation sur le nœud de départ (y compris **Exclude the applicant**) et le surcharger étape par étape ; l'option « Specific users » d'un périmètre est enregistrée séparément pour chaque environnement.

![Actions autorisées sur le nœud de revue financière : rejet, renvoi, actions personnalisées, transfert avec périmètre des personnes, délégation et ajout de signataires](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-actions-20261225.webp)

### Permissions des champs

Dans l'onglet **Fields** d'un nœud, définissez chaque champ comme masqué, lecture seule, modifiable ou obligatoire.

- L'initiation initiale et la révision après un renvoi se configurent séparément.
- Par défaut, les nouveaux champs sont modifiables à l'initiation et en révision, et en lecture seule aux autres étapes. Pensez à masquer les champs confidentiels aux étapes qui ne doivent pas y accéder.
- Tous les intervenants d'une même étape voient exactement les mêmes champs. Scindez l'étape en deux si des personnes doivent avoir des vues différentes.

![L'onglet Fields du nœud de revue financière, permettant de définir chaque champ en masqué, lecture seule, modifiable ou obligatoire](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-permissions-20261225.webp)

### Pages de nœud personnalisées

Pour disposer des colonnes, des groupes ou des aides dynamiques, cliquez sur **Customize the interface with the Agent** dans l'onglet **Interface** du nœud, ou demandez à un Agent local de la maintenir. Pour les permissions, les aperçus et les limites, consultez [Limites et repli des pages de formulaire personnalisées](reference/form-pages.md) (pour la configuration de l'hôte et les API développeur, voir [Développement de pages de formulaire personnalisées](reference/form-pages.md)).

En cas d'erreur de chargement d'une page personnalisée, le formulaire standard prend automatiquement le relais afin que les intervenants puissent toujours finaliser la validation.

<span id="notification-overrides"></span>
## Surcharges de notifications

Sans réglage propre, une validation utilise les [notifications par défaut](manage.md#notifications-par-défaut) de l'application. Pour modifier les destinataires, les canaux ou les textes, surchargez-les à l'un des deux niveaux suivants :

- **Toute la validation** : onglet **Notifications** du concepteur.
- **Une étape précise** : onglet **Notifications** du nœud, qui prévaut sur le réglage global de la validation.

Utilisez **Insert variable** pour insérer le titre de la demande, le nom de l'étape ou un commentaire. L'aperçu ci-dessous s'appuie sur des données d'exemple. Enregistrez chaque langue séparément.

![L'onglet Notifications, listant par événement les destinataires, les canaux et la source du texte](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-notifications-20261225.webp)

## Vues Événements et Code

La conception de flux propose deux vues supplémentaires pour auditer un circuit. Elles sont réservées au concepteur Pro ; l'édition Community ne propose qu'un diagramme et une liste de nœuds en lecture seule.

Le code affiché dans ces deux vues est en lecture seule : confiez toute modification des hooks d'événements ou de la logique applicative à l'Agent en ligne ou à un Agent local. Seul `flow.json` est ajustable via le panneau latéral droit du nœud.

- **Events** : répertorie ce que la validation déclenche automatiquement à chaque moment clé et quelles tables elle lit ou écrit. Activez **Defined only** pour masquer les événements inutilisés. Pour modifier un comportement, cliquez sur **Ask the Agent to change it** ; voir [Mécanismes et limites des hooks de données métier](reference/hooks.md) pour les moments d'exécution et les points de contrôle.
- **Code** : présente l'ensemble des fichiers de la validation, avec recherche et comparaison par rapport à la version active ; voir [Structure d'un paquet de validation](reference/files.md) pour le rôle de chaque fichier. Lorsque `flow.json` est ouvert, les paramètres du nœud correspondant s'affichent à droite.

![La vue Events, répertoriant les actions automatiques par événement avec leurs déclencheurs et les tables lues ou écrites](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-events-20261225.webp)

## Avant la mise en ligne

1. **Corriger les contrôles** : l'en-tête indique le nombre de points restant à vérifier. Ouvrez la liste pour accéder directement à chaque point et le résoudre. Pour les éléments nécessitant une modification de code, cliquez sur **Fix with Agent**.
2. **Simuler** : saisissez quelques jeux de données représentatifs pour observer les étapes parcourues et les intervenants désignés. Aucune demande réelle n'est créée.
3. **Exécuter les tests** : ouvrez **More actions › Test results** et cliquez sur **Run tests** pour confirmer que les règles existantes restent respectées.

Une fois tous les voyants au vert, cliquez sur **Use this version** ; pour les étapes complètes de comparaison, de bascule et de retour arrière, consultez [Vérifier avant la mise en ligne](versions.md#vérifier-avant-la-mise-en-ligne).

![Simulation d'une soumission : après saisie des données, les étapes et intervenants traversés s'affichent](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-sim-20261225.webp)

## Concepteur ou Agent ?

| À faire dans le concepteur | À confier à un Agent |
| --- | --- |
| Nom, description, modèles d'impression | Nouvelles validations et refontes importantes |
| Ajouter ou supprimer des champs et des nœuds | Conditions portant sur plusieurs champs |
| Intervenants et permissions de champs | Règles de contrôle et calculs automatiques |
| Canaux et textes de notification | Mise à jour de données métier |
| Prévisualiser, simuler et tester | Pages et actions personnalisées |

Pour formuler efficacement vos demandes, consultez [Concevoir avec un Agent](design-with-agent.md).
