---
title: Types de nœuds
description: "Types de nœuds de validation NocoBase 3 : démarrage, validation, traitement, branche conditionnelle, validation parallèle, copie et sous-flux, incluant règles d'affectation, vote, actions et permissions."
---

Un flux de validation assemble plusieurs types de nœuds. Dans le concepteur Pro, cliquez sur **+** entre deux étapes ou demandez à un Agent local ou en ligne de configurer `flow.json`.

## Démarrage

Le nœud Démarrage définit qui peut soumettre une demande et les règles globales du flux :

- **Initiateurs et brouillons** : autoriser tout le monde ou des rôles/utilisateurs précis, et activer l'enregistrement en brouillon.
- **Règles de retrait** : autoriser ou non le retrait d'une demande en cours (par défaut uniquement avant toute action ; transfert et ajout de signataires comptent comme action).
- **Déduplication (Pro+)** : fusionner les validations répétées par la même personne.
- **Poste vacant et demandeur comme intervenant** : définir le comportement en l'absence d'intervenant (**When no handler is found** : échec, transmission à l'administrateur pour assignation ou approbation automatique) ou lorsque l'intervenant est le demandeur. Les validations créées dans le concepteur Pro écrivent `"onEmpty": "admin"` par défaut ; les versions plus anciennes qui omettent `onEmpty` continuent d'échouer avec `NO_ASSIGNEE` même après un passage à Pro, plutôt que de basculer implicitement.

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
| Personnes précises | Leaders or members of specific departments | Responsables ou membres des départements choisis, dans cet environnement uniquement |
| Issu du formulaire | User field | La personne sélectionnée par le demandeur |

- Lorsqu'un département n'a pas de responsable, le réglage **When nobody leads it** indique s'il faut remonter au niveau supérieur (**Look further up**) ou considérer le poste vacant (**Treat as vacant**). Si le demandeur est lui-même responsable de son département, le responsable du département supérieur prend le relais.
- La sélection par département ou supérieur requiert le plugin départements ainsi qu'un département principal pour le demandeur. L'option **Direct superiors first** nécessite en plus la fonctionnalité de supérieurs directs de l'édition Enterprise. En Community, un [Agent local](agent.md#configurer-les-validations-avec-un-agent-local) définit ces règles dans le paquet de validation ; avec Pro, vous pouvez aussi les choisir dans le concepteur.
- **Intervenants par environnement** : les utilisateurs précis (**Specific users**) et les départements choisis par nom dans le concepteur sont enregistrés uniquement pour l'environnement actif et omis du fichier `flow.json` exporté. Une personne disposant de « Configure approval participants » peut remplacer les intervenants par défaut de n'importe quelle étape dans l'environnement actif ; l'étape affiche **Modified in this environment** et propose **Restore default**.
- Cliquez sur **Preview users** et sélectionnez une personne dans **Preview as if started by** pour voir qui traiterait sa demande et selon quelle règle.

![Paramètres du nœud de revue responsable : menu Add people ouvert avec ses trois groupes d'options, à côté de Preview users](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-assignee-20261225.webp)

> [!NOTE]
> Lorsque le plugin départements est activé, les règles relatives au département ou au supérieur (telles que le responsable du département du demandeur ou son supérieur direct) passent les contrôles hors ligne et les builds du dépôt. En revanche, les départements choisis par identifiant spécifique diffèrent selon les environnements et doivent être configurés par environnement ; voir [Isolation des flux et des intervenants par environnement](../../../develop/app/approvals/definition.md#isolation-des-flux-et-des-intervenants-par-environnement).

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

- Les expressions peuvent référencer les champs du formulaire (`values.<champ>`), les attributs du demandeur, ainsi que les issues et valeurs d'étapes précédentes (notamment les compteurs de branches d'une validation parallèle et les champs retournés par un sous-flux ; les champs à sélection multiple prennent en charge les opérateurs d'ensemble `contains any` / `contains all` / `contains none of`).
- Conservez toujours une branche par défaut en dernière position afin que chaque demande suive un chemin défini.

## Validation parallèle

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Un nœud **Validation parallèle** (`parallel`) sollicite simultanément l'avis de plusieurs départements ou rôles sur une même demande puis fusionne leurs décisions en un résultat consolidé (par exemple, revues parallèles Juridique, Finance et Sécurité sur un contrat fournisseur). Lorsque plusieurs personnes répondent à une même étape de revue, utilisez plutôt un nœud Validation unique en mode `Everyone` ou par ratio/nombre ; pour un formulaire distinct doté de son propre flux, utilisez un [Sous-flux](#sous-flux).

![Nœud de validation parallèle dans le concepteur de flux : branches Juridique, Finance et Sécurité conditionnelle sur le canevas, avec les règles de jonction à droite](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-parallel-20261231.webp)

- **Branches** : exige au moins deux branches, chacune contenant un seul nœud Validation avec ses propres intervenants, mode de validation, actions autorisées, permissions de champs, événements et notifications. Il n'est pas permis d'imbriquer un nœud de traitement, de copie, de branche conditionnelle, de sous-flux ou une autre validation parallèle dans une branche.
- **Conditions de participation** : chaque branche peut déclarer une condition `when` facultative évaluée une seule fois à l'entrée de l'étape. Contrairement à une branche conditionnelle, une condition impossible à évaluer (par exemple la comparaison d'un champ vide) **inclut** la branche et le consigne dans l'activité afin qu'une valeur manquante ne saute jamais silencieusement une revue. Si aucune branche ne participe, l'étape est ignorée et le flux poursuit sa route.
- **Règle de jonction et court-circuit** :
  - **All branches** (`all`, par défaut) : chaque branche participante doit approuver ; le premier rejet clôture l'étape comme non approuvée.
  - **Any branch** (`any`) : la première branche approuvée fait réussir l'étape ; elle n'échoue que si toutes les branches participantes rejettent.
  - **End once the result is certain** (`shortCircuit`, activé par défaut) : clôture les tâches des branches restantes dès que l'issue est tranchée ; désactivez cette option pour attendre la décision de chaque branche participante.
- **Lorsque les branches n'approuvent pas** : choisissez de **rejeter** la demande, de la **renvoyer** au demandeur ou de **continuer** avec l'issue `rejected` afin que des branches en aval puissent réagir. Toutes les branches rejetées, leurs valideurs et leurs commentaires sont regroupés dans la progression, l'activité et les notifications.
- **Renvois et tâches multibranches** : un renvoi depuis n'importe quelle branche renvoie immédiatement la demande au demandeur ou à une étape antérieure au nœud parallèle (jamais vers une autre branche). Si une même personne intervient dans plusieurs branches, chaque branche crée une tâche distincte qui n'est jamais dédupliquée.
- **Résultats en aval** : les branches conditionnelles et sous-flux ultérieurs peuvent lire l'issue parallèle (`approved`, `skipped` ou `rejected`), les compteurs de branches approuvées/rejetées/totales ainsi que l'issue de chaque branche individuelle.

## Copie (CC)

Un nœud Copie (CC) informe les parties prenantes sans bloquer l'avancement du flux :

- Les destinataires peuvent être des rôles, des utilisateurs spécifiques ou le demandeur. Avec le plugin départements, il peut aussi s'agir de membres ou de responsables de département et de supérieurs.
- Les étapes CC prennent uniquement en charge **masqué** et **lecture seule** ; les champs masqués sont exclus de la page et des notifications.
- Les destinataires consultent la demande dans **En copie** et cliquent sur **Marquer comme lu**.

## Sous-flux

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Un nœud **Sous-flux** (`subflow`) lance une autre validation au sein de la même application, attend sa fin, puis poursuit, renvoie ou clôture la demande parente (par exemple, lancer une demande d'avance de caisse au cours d'une validation de déplacement à l'étranger, ou lancer une demande de tampon officiel dans un circuit de contrat).

![Nœud de sous-flux dans le concepteur de flux : configuration de la validation cible, du demandeur, du mode de démarrage et des correspondances de champs d'entrée](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-subflow-20261231.webp)

- **Validation cible** : choisissez n'importe quelle validation de la même application disposant d'une version active utilisable ; une validation désactivée peut tout de même être démarrée par une étape de sous-flux. Les validations référencées ne peuvent pas être supprimées, et leur désactivation ou le changement de leur version avertit des validations parentes qui en dépendent.
- **Demandeur et mode de démarrage** :
  - **Demandeur** : reprend par défaut le demandeur de la validation parente, ou se résout depuis un champ utilisateur, un rôle, un département ou un utilisateur spécifique par environnement ; la résolution doit aboutir à un unique utilisateur actif, faute de quoi l'étape rejoint la file administrateur [Incidents de sous-flux](manage.md#gérer-les-incidents-de-sous-flux).
  - **Submit automatically** (`auto`, par défaut) : soumet directement les champs mappés ; si les données échouent à la validation, un brouillon est créé à la place pour le demandeur du sous-flux.
  - **The subflow's applicant completes and submits it** (`manual`) : notifie le demandeur du sous-flux et crée un brouillon portant l'étiquette **To submit** dans **Started by me › Drafts** (nécessaire lorsque la validation enfant comporte des champs obligatoires non mappables tels que des sous-tables).
- **Correspondance des champs d'entrée et de sortie** : associez les champs entre la validation parente et la validation enfant (les sous-tables ne peuvent pas être mappées). Les champs de sortie sélectionnés peuvent réécrire des champs de la demande parente ou rester disponibles en tant que résultats d'étape pour les conditions et sous-flux suivants. Attention : **toute personne autorisée à consulter la demande parente voit les résultats d'étape retournés**, même sans accès à la demande enfant — évitez d'exposer des champs confidentiels.
- **Cycle de vie et politiques d'échec** :
  - Renvoyer la demande enfant pour révision maintient la demande parente en attente sur le même document enfant ; retirer ou clôturer la demande parente clôture également sa demande enfant ouverte.
  - **En cas de rejet** (`onRejected`) : rejeter la demande parente, la renvoyer à son demandeur ou continuer avec l'issue `rejected`.
  - **En cas d'annulation, d'interruption ou de suppression du brouillon** (`onCancelled`) : annuler la demande parente ou la renvoyer à son demandeur.
- **Simulation** : lors de la simulation dans le concepteur d'un flux comportant un sous-flux, indiquez comment le sous-flux se termine et quels résultats il retourne afin de prévisualiser les branches en aval.

Pour enregistrer des nœuds d'attente personnalisés vers des systèmes externes via un plugin d'extension, consultez [Développement › Développement d'extensions](../../../develop/app/approvals/extensions.md#nœuds-de-flux-personnalisés).
