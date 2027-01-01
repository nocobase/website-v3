---
title: Utiliser les Agents
description: "Utiliser les Agents de code locaux et l'Agent en ligne pour créer, modifier et tester des validations NocoBase 3, et comprendre le rôle des Agents sur les tâches en attente."
---

Dans NocoBase 3, nous recommandons de recourir d'abord à un **Agent** pour concevoir et orchestrer vos circuits de validation. En édition Community, un Agent local travaille directement dans le dépôt de l'application ; l'édition Pro y ajoute le [concepteur de flux](config.md) pour le contrôle visuel et les ajustements ciblés.

Orchestrer les validations avec un Agent offre quatre avantages clés :

- **Compréhension directe de la logique métier** : décrivez en langage naturel les rôles, les branches multicritères et les permissions par champ pour générer le flux complet sans le configurer nœud par nœud. Les détails omis sont complétés selon les pratiques courantes, et toute ambiguïté est clarifiée avant d'appliquer les modifications.
- **Génération et exécution de tests automatisés** : chaque règle métier est traduite en scénario de test automatisé puis exécutée afin de vérifier les seuils de branchement et les permissions avant la mise en ligne, sans casser les règles existantes.
- **Prise en charge des extensions de code et d'interfaces sur mesure** : au-delà des formulaires et nœuds standards, l'Agent peut écrire des [événements](../../../develop/app/approvals/hooks.md) (Community prend en charge les événements de base ; Pro ajoute la base externe et la synchronisation asynchrone) et des [pages de formulaire personnalisées](../../../develop/app/approvals/form-pages.md) (Pro), et les développeurs peuvent ajouter des [actions de validation personnalisées](../../../develop/app/approvals/extensions.md#actions-de-validation-personnalisées).
- **Modifications auditables avec validation humaine** : chaque changement produit un diff lisible, un résumé des tests et un rapport d'accès aux données, tandis que l'activation ou le changement de version requiert toujours une confirmation humaine.

Les deux approches reposent sur le même format de définition de validation. Choisissez celle qui correspond à votre mode de travail et à votre édition :

| Critère | Agent local | Agent en ligne (Pro+) |
| --- | --- | --- |
| Espace de travail | Répertoire source de l'application (ex. : Claude Code, Codex) | Interface d'administration dans le navigateur |
| Cible modifiée | Fichiers sources de validation dans le dépôt Git | Version de validation dans l'environnement actif |
| Mise en service | Commitée, compilée et livrée via la [livraison via Git](config.md#gestion-des-versions), puis activée manuellement | Vérifiée dans le concepteur, puis activée via **Use this version** |
| Extensions | Événements de base, actions personnalisées ; événements base externe et pages de formulaire (Pro) | Événements, pages de formulaire, complétion des champs |
| Prérequis | Répertoire source de l'application et agent de code | [Installer Pro](quickstart.md#installer-pro-facultatif) et activer un modèle de chat dans **System settings › AI › Model services** |
| Édition | Community et Pro | Pro |

Privilégiez un **Agent local** lorsque les validations évoluent de concert avec le code de l'application, font l'objet de pull requests, sont déployées sur plusieurs environnements ou requièrent de nouvelles actions de validation personnalisées. Utilisez l'**Agent en ligne** lorsque les administrateurs souhaitent créer, itérer ou compléter des libellés de champs directement dans un environnement en cours d'exécution.

## Configurer les validations avec un Agent local

Un Agent local intervient dans le répertoire source de l'application en quatre temps :

1. **Formuler le besoin** : décrivez en langage naturel, depuis le répertoire source, la validation à créer ou à modifier.
2. **Générer et tester** : l'Agent crée ou met à jour les fichiers de validation et exécute automatiquement en arrière-plan les commandes d'ingénierie des validations pour les contrôles statiques et les tests automatisés isolés — vous n'avez pas besoin de lancer les commandes CLI manuellement. En cas d'ambiguïté sur les règles, il pose ses questions avant d'interpréter.
3. **Prévisualiser et relire** : examinez le formulaire et le flux dans l'application locale, puis vérifiez deux points dans la réponse de l'Agent et dans la pull request (voir [Structure d'un paquet de validation](../../../develop/app/approvals/definition.md) pour repérer les fichiers modifiés) :
   - **Diff** : les modifications restent limitées à la validation ciblée, avec des champs, étapes, conditions et intervenants exacts. Portez une attention particulière aux nouvelles lectures ou écritures sur les données métier.
   - **Résultats des tests** : chaque règle métier dispose de son test et tous les tests passent.
4. **Livrer et activer** : fusionnez les modifications et déployez-les via la [livraison via Git](config.md#gestion-des-versions), puis suivez [Vérifier avant la mise en ligne](config.md#gestion-des-versions) dans l'environnement cible avant d'activer.

Si le diff de code est difficile à lire directement, demandez à l'Agent de le résumer :

```prompt
Résume cette modification en termes métier simples et, pour chacune de mes exigences, indique quel test la couvre et quel a été son résultat.
```

### Formuler ses besoins

Que vous travailliez avec un Agent local ou en ligne, préciser cinq points dès le départ évite les allers-retours :

- **Qui initie la demande** : tout le monde ou certains rôles précis.
- **Qui valide** : qui intervient à chaque étape, et s'il suffit d'une seule validation ou si tous les valideurs doivent approuver.
- **Conditions** : quelles étapes s'appliquent selon le montant, le type ou le département, avec des bornes explicites (par exemple, préciser si « supérieur à 50 000 » inclut ou non 50 000).
- **Visibilité et édition des champs** : quels champs chaque étape peut consulter, modifier ou ne doit pas voir.
- **Actions post-validation** : qui reçoit une copie ou une notification, et si des données métier doivent être mises à jour.

Les points non précisés sont complétés selon les usages courants et récapitulés dans la réponse de l'Agent. Si un rôle demandé n'existe pas ou si plusieurs personnes portent le même nom, l'Agent demande confirmation avant d'agir.

### Prompts types de référence

Les exemples ci-dessous portent sur une validation d'achat d'équipement. Avec l'Agent en ligne, ouvrez d'abord la validation concernée dans le concepteur avant d'envoyer les prompts de suivi.

| Scénario | Exemple de prompt | Résultat attendu et remarques |
| --- | --- | --- |
| Créer une validation | Crée une validation d'achat d'équipement. Le demandeur renseigne le nom de l'article, la quantité, le montant total, la date souhaitée et le motif, et peut joindre des devis. Le rôle responsable de département valide d'abord, puis le rôle finance. Une fois la demande approuvée, mets l'équipe achats en copie. | Génère une validation complète avec champs de formulaire, deux étapes de validation séquentielles, une étape de copie et des tests de base. |
| Ajouter une étape pour les gros montants | Pour les achats dépassant 50 000 au total, ajoute une validation par la direction générale après la finance. Garde le flux inchangé jusqu'à 50 000 inclus. | Ajoute une branche sur le montant et l'étape direction générale, avec des tests aux bornes en dessous, exactement égal et au-dessus de 50 000. |
| Faire valider par le chef de département | Modifie la première étape afin que le responsable du département du demandeur valide. Si ce département n'a pas de responsable, remonte dans la hiérarchie des départements. | Résout le responsable à partir du département principal du demandeur et remonte si le poste est vacant. Nécessite le plugin départements. |
| Définir des permissions par champ | Autorise la finance à modifier le montant total et à ajouter des pièces jointes lors de sa validation. Le responsable de département et la direction générale sont en lecture seule. Masque le motif à l'équipe achats lorsqu'elle est mise en copie. | Configure les permissions masqué, lecture seule et modifiable par étape. Tous les membres d'une même étape partagent la même visibilité ; l'Agent propose de scinder l'étape si les vues diffèrent. |
| Mettre à jour les données métier après approbation | Lorsqu'un achat est approuvé, déduis le montant du budget du département demandeur ; ne touche pas au budget en cas de rejet ou d'annulation. | Génère un événement de validation qui déduit le budget à l'approbation, ou liste les prérequis si la table de budget manque. Voir [Développement › Événements](../../../develop/app/approvals/hooks.md). |
| Diagnostiquer pourquoi une version ne peut pas être utilisée | Pourquoi cette version de la validation d'achat d'équipement ne peut-elle pas encore être utilisée ? Liste ce qui manque et où le renseigner. | L'Agent en ligne inspecte la version de l'environnement actif ; l'Agent local vérifie les fichiers du dépôt. Pour les intervenants manquants, voir [Intervenants dans plusieurs environnements](config.md#gestion-des-versions). |

## Configurer les validations avec l'Agent en ligne

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

L'Agent en ligne est accessible depuis trois points d'entrée de l'interface d'administration :

- **Créer une validation** : cliquez sur **Describe it to the Agent** dans l'onglet **Flows** de la gestion des validations.
- **Modifier une validation** : cliquez sur **Ask Agent** dans le concepteur ; il connaît automatiquement le circuit et la version ouverts.
- **Compléter des champs** : cliquez sur **Complete with Agent** sous **Form fields** pour renseigner les libellés traduits, textes d'options et styles d'affichage des champs existants.

![Demande à l'Agent en ligne dans la gestion des validations pour créer une validation d'achat d'équipement ; le panneau liste ce qu'il peut et ne peut pas faire](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-create-request-20261225.webp)

Une fois la modification terminée, l'Agent indique ce qui a été mis à jour, si les vérifications ont réussi et comment des jeux de données types traversent le flux. Lorsqu'un tour modifie des fichiers du paquet de validation, une carte **Changes this turn** apparaît sous la réponse (listant les fichiers modifiés et le nombre de lignes ajoutées/supprimées, conservée 30 jours) ; cliquez sur n'importe quel fichier pour ouvrir la boîte unifiée **View changes** pour ce tour uniquement, avec un commutateur permettant de basculer vers l'ensemble des changements par rapport à la version active :

![Réponse de l'Agent présentant les résultats des tests, les valeurs par défaut ajustables et les étapes de reprise par un humain](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-reply-20261225.webp)

Vérifiez ensuite le résultat dans le concepteur en trois étapes (en prenant pour exemple le brouillon V2 de la note de frais) :

1. **Vérifier la version et le flux** : assurez-vous que le numéro de version correspond à la réponse de l'Agent (①), que la condition et le montant respectent votre demande (②) et passez en revue chaque étape marquée `Changed` (③) ; cliquez sur un badge de modification ou sur **More actions › View changes** dans l'en-tête pour inspecter les changements structurés complets, les diffs de code et tous les fichiers.

   ![Un brouillon V2 dans le concepteur, avec le numéro de version, la condition de montant et l'étape de cosignature financière mis en évidence](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-version-20261226.webp)

2. **Vérifier les résultats des tests** : ouvrez **More actions › Test results**, cliquez sur **Run tests**, puis confirmez qu'aucun test n'a échoué (①) et que chaque règle est couverte (②).

   ![La boîte de dialogue des résultats de tests, indiquant le nombre de tests réussis et la liste des cas vérifiés](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-tests-20261226.webp)

3. **Vérifier le résumé des changements et activer** : une personne disposant de « Publish approval flows » clique sur **Use this version** et vérifie les risques (y compris les références de sous-flux et les accès aux données ajoutés), l'état des tests et le résumé compact des changements avant de confirmer — en cliquant sur **View all changes** dès qu'un contrôle fichier par fichier est nécessaire.

   ![La boîte de confirmation avant d'utiliser la V2, affichant l'avis de référence de sous-flux, l'état des tests, le résumé des changements et View all changes](https://static-docs.nocobase.com/v3/manual/foundation/approvals/use-version-20261231.webp)

Confirmez pour activer la version si tout est exact ; sinon, annulez et poursuivez les ajustements avec l'Agent.

<span id="online-agent-permissions-and-limits"></span>

### Permissions et limites de l'Agent en ligne

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

L'Agent en ligne agit en votre nom et ne dépasse jamais vos propres droits. En complément de vos permissions utilisateur, un administrateur doit sélectionner **Custom scope** sous **Action permissions** de l'Agent et lui accorder les droits nécessaires :

| Action souhaitée | Permissions à sélectionner |
| --- | --- |
| Consulter les validations et versions | View approval flows |
| Consulter les demandes d'autres personnes | View all approvals |
| Créer et modifier des flux (sans code) | View approval flows, Manage approval flows |
| Écrire des événements et du code de pages d'étape personnalisées | View approval flows, Manage approval flows, Edit approval code |
| Ajuster uniquement les intervenants de cet environnement | View approval flows, Configure approval participants |

> [!NOTE]
> Avec « Follow current user (business operations only) », l'Agent ne dispose d'aucune permission de gestion des validations et ne peut même pas consulter les flux. « Edit approval code » permet d'écrire des événements dotés d'un accès base de données de niveau système, et « Publish approval flows » contrôle l'activation des versions et des validations — ces deux permissions présentent un risque élevé et ne doivent être accordées qu'aux administrateurs système.

L'Agent est soumis aux mêmes contrôles de permissions qu'une personne. Avec « View all approvals », par exemple, il peut consulter les demandes d'autres utilisateurs. Les commandes à confirmer doivent être exécutées par une personne ; l'Agent en ligne ne peut pas les lancer, même avec la permission, et indique la page à ouvrir :

- Utiliser une version, ou activer et désactiver une validation (même si « Publish approval flows » est accordée).
- Importer une validation, ou supprimer une validation ou une version.
- Interrompre une demande, exécuter une passation de tâches, reprendre des incidents de sous-flux ou relancer une synchronisation externe.

L'édition en ligne comporte également les limites suivantes :

- Lors de la modification d'une version active, l'Agent la duplique dans une nouvelle version candidate au lieu de modifier la version en service sur place.
- Une version ayant déjà reçu une demande n'est plus modifiable ; dupliquez-la pour travailler sur la copie.
- Les images et autres fichiers binaires ne peuvent ni être lus ni être générés.
- Les nouvelles sessions disposent par défaut de 200 étapes de modèle par tour (configurable via `approvals.agentMaxSteps`), et chaque commande s'exécute au maximum 10 secondes ; découpez les changements volumineux en plusieurs demandes.

## Assister les tâches en attente avec un Agent

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Les Agents métier peuvent assister les valideurs et administrateurs dans leurs tâches en attente tout en laissant toujours la décision finale à un humain :

- **Pré-analyse et brouillons de commentaires** : dans les applications dotées d'un Agent d'aide à la validation, l'Agent analyse la demande selon vos critères, signale les risques et prépare un brouillon de commentaire pour le valideur.
- **Consultation en lecture seule et aperçu de passation** : un Agent autorisé peut consulter des demandes, rechercher des utilisateurs, vérifier une version candidate et prévisualiser l'impact d'une passation de tâches.
- **Décisions finales réservées aux humains** : approuver, rejeter, renvoyer, activer une version, importer/supprimer une validation et exécuter une passation exigent toujours une validation humaine.
