---
title: Types de nœuds
description: "Types de nœuds de validation NocoBase 3 : démarrage, validation, traitement, branche conditionnelle, copie et sous-flux, incluant règles d'affectation, vote, actions et permissions."
---

Un flux de validation assemble plusieurs types de nœuds. Dans le concepteur Pro, cliquez sur **+** entre deux étapes ou demandez à un Agent local ou en ligne de configurer `flow.json`.

## Démarrage

Le nœud Démarrage définit qui peut soumettre une demande et les règles globales du flux :

- **Initiateurs et brouillons** : autoriser tout le monde ou des rôles/utilisateurs précis, et activer l'enregistrement en brouillon.
- **Règles de retrait** : autoriser ou non le retrait d'une demande en cours (par défaut uniquement avant toute action ; transfert et ajout de signataires comptent comme action).
- **Déduplication (Pro+)** : fusionner les validations répétées par la même personne.
- **Poste vacant et demandeur comme intervenant** : définir le comportement en l'absence d'intervenant (échec, réaffectation par administrateur ou approbation automatique) ou lorsque l'intervenant est le demandeur.

## Validation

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
> Gérez dans le concepteur de l'environnement cible les validations qui désignent les intervenants par département ou supérieur hiérarchique. Les contrôles hors ligne et les builds du dépôt ne chargent pas le plugin départements et les identifiants de département diffèrent selon les environnements, si bien que ces règles ne peuvent pas être compilées avec le dépôt de l'application ; voir [Isolation des flux et des intervenants par environnement](../../../develop/app/approvals/definition.md#isolation-des-flux-et-des-intervenants-par-environnement).

<span id="replace-a-person"></span>

### Modes de validation

Lorsque plusieurs personnes valident conjointement une étape, définissez la règle d'approbation :

| Mode | Condition d'approbation |
| --- | --- |
| Any one | Une seule personne approuve |
| Everyone | Tout le monde approuve, éventuellement dans un ordre défini |
| By ratio or by count | Le pourcentage ou le nombre de voix défini est atteint |

### Actions autorisées et périmètre des personnes

Activez ou désactivez une par une les possibilités de rejeter, renvoyer, transférer, déléguer et ajouter des signataires à cette étape, et indiquez si un commentaire est obligatoire. Si l'application propose des [actions de validation personnalisées](../../../develop/app/approvals/extensions.md#actions-de-validation-personnalisées), activez-les également ici.

Cliquez sur **Set people** pour limiter qui peut recevoir un transfert, être ajouté comme signataire ou reprendre des tâches par réaffectation administrateur et passation de tâches. Vous pouvez définir un périmètre par défaut pour toute la validation sur le nœud de départ (y compris **Exclude the applicant**) et le surcharger étape par étape ; l'option « Specific users » d'un périmètre est enregistrée séparément pour chaque environnement.

![Actions autorisées sur le nœud de revue financière : rejet, renvoi, actions personnalisées, transfert avec périmètre des personnes, délégation et ajout de signataires](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-actions-20261225.webp)

### Permissions des champs

Dans l'onglet **Fields** d'un nœud, définissez chaque champ comme masqué, lecture seule, modifiable ou obligatoire.

- L'initiation initiale et la révision après un renvoi se configurent séparément.
- Par défaut, les nouveaux champs sont modifiables à l'initiation et en révision, et en lecture seule aux autres étapes. Pensez à masquer les champs confidentiels aux étapes qui ne doivent pas y accéder.
- Tous les intervenants d'une même étape voient exactement les mêmes champs. Scindez l'étape en deux si des personnes doivent avoir des vues différentes.

![L'onglet Fields du nœud de revue financière, permettant de définir chaque champ en masqué, lecture seule, modifiable ou obligatoire](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-permissions-20261225.webp)

## Traitement

Un nœud Traitement sert à compléter le formulaire ou exécuter une tâche métier sans vote d'approbation ou de rejet.

- Réutilise les mêmes règles d'affectation et permissions de champs qu'un nœud Validation.
- L'intervenant renseigne les champs modifiables puis clique sur **Terminer** (commentaire facultatif par défaut) pour passer à l'étape suivante ; le renvoi peut aussi être activé.

## Branche conditionnelle

Un nœud Branche conditionnelle évalue les conditions de gauche à droite et suit la première branche vérifiée :

- Les expressions peuvent référencer les champs du formulaire (`values.<champ>`), les attributs du demandeur ou le résultat d'étapes précédentes.
- Conservez toujours une branche par défaut en dernière position afin que chaque demande suive un chemin défini.

## Copie (CC)

Un nœud Copie (CC) informe les parties prenantes sans bloquer l'avancement du flux :

- Les destinataires peuvent être des rôles, utilisateurs spécifiques, le demandeur ou des membres/responsables de département (Pro+ avec le plugin départements).
- Les étapes CC prennent uniquement en charge **masqué** et **lecture seule** ; les champs masqués sont exclus de la page et des notifications.
- Les destinataires consultent la demande dans **En copie** et cliquent sur **Marquer comme lu**.

## Sous-flux

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Lorsqu'une étape doit attendre une vérification de conformité externe, un sous-processus parallèle ou un flux imbriqué avant de poursuivre la validation principale, les plugins peuvent enregistrer un type de nœud personnalisé auprès du moteur et reprendre l'étape une fois le sous-processus terminé. Voir [Développement › Développement d'extensions](../../../develop/app/approvals/extensions.md#nœuds-de-flux-personnalisés).
