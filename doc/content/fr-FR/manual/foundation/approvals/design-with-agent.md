---
title: Concevoir avec un Agent
description: Découvrez pourquoi il est recommandé de confier d'abord l'orchestration des validations à un Agent, comment choisir entre Agent local et Agent en ligne, formuler vos besoins, orchestrer et contrôler les résultats, configurer les permissions de l'Agent en ligne et réutiliser des prompts types.
---

Dans NocoBase 3, nous recommandons de recourir d'abord à un **Agent** pour concevoir et orchestrer vos circuits de validation. En édition Community, un Agent local travaille directement dans le dépôt de l'application ; l'édition Pro y ajoute le [concepteur de flux](designer.md) pour le contrôle visuel et les ajustements ciblés.

Orchestrer les validations avec un Agent offre quatre avantages clés :

- **Compréhension directe de la logique métier** : décrivez en langage naturel les rôles, les branches multicritères et les permissions par champ pour générer le flux complet sans le configurer nœud par nœud. Les détails omis sont complétés selon les pratiques courantes, et toute ambiguïté est clarifiée avant d'appliquer les modifications.
- **Génération et exécution de tests automatisés** : chaque règle métier est traduite en scénario de test automatisé puis exécutée afin de vérifier les seuils de branchement et les permissions avant la mise en ligne, sans casser les règles existantes.
- **Prise en charge des extensions de code et d'interfaces sur mesure** : au-delà des formulaires et nœuds standards, l'Agent peut écrire des [hooks de données métier](../../../core/using-plugins/approvals/hooks.md) (Pro), des [actions de validation personnalisées](../../../core/using-plugins/approvals/actions.md) et des [pages de formulaire personnalisées](../../../core/using-plugins/approvals/form-pages.md) (Pro).
- **Modifications auditables avec validation humaine** : chaque changement produit un diff lisible, un résumé des tests et un rapport d'accès aux données, tandis que l'activation ou le changement de version requiert toujours une confirmation humaine.

## Choisir entre Agent local et Agent en ligne

Les deux approches reposent sur le même format de définition de validation. Choisissez celle qui correspond à votre mode de travail et à votre édition :

| Critère | Agent local | Agent en ligne (Pro+) |
| --- | --- | --- |
| Espace de travail | Répertoire source de l'application (ex. : Claude Code, Codex) | Interface d'administration dans le navigateur |
| Cible modifiée | Fichiers sources de validation dans le dépôt Git | Version de validation dans l'environnement actif |
| Mise en service | Commitée, compilée et livrée via la [livraison via Git](versions.md#git-delivery), puis activée manuellement | Vérifiée dans le concepteur, puis activée via **Use this version** |
| Extensions | Actions personnalisées ; hooks et pages de formulaire (Pro) | Hooks, pages de formulaire, complétion de champs |
| Prérequis | Répertoire source de l'application et agent de code | [Installer Pro](quickstart.md#install-pro-optional) et activer un modèle de chat dans **System settings › AI › Model services** |
| Édition | Community et Pro | Pro |

Privilégiez un **Agent local** lorsque les validations évoluent de concert avec le code de l'application, font l'objet de pull requests, sont déployées sur plusieurs environnements ou requièrent de nouvelles actions de validation personnalisées. Utilisez l'**Agent en ligne** lorsque les administrateurs souhaitent créer, itérer ou compléter des libellés de champs directement dans un environnement en cours d'exécution.

## Formuler ses besoins

Que vous travailliez avec un Agent local ou en ligne, préciser cinq points dès le départ évite les allers-retours :

- **Qui initie la demande** : tout le monde ou certains rôles précis.
- **Qui valide** : qui intervient à chaque étape, et s'il suffit d'une seule validation ou si tous les valideurs doivent approuver.
- **Conditions** : quelles étapes s'appliquent selon le montant, le type ou le département, avec des bornes explicites (par exemple, préciser si « supérieur à 50 000 » inclut ou non 50 000).
- **Visibilité et édition des champs** : quels champs chaque étape peut consulter, modifier ou ne doit pas voir.
- **Actions post-validation** : qui reçoit une copie ou une notification, et si des données métier doivent être mises à jour.

Les points non précisés sont complétés selon les usages courants et récapitulés dans la réponse de l'Agent. Si un rôle demandé n'existe pas ou si plusieurs personnes portent le même nom, l'Agent demande confirmation avant d'agir.

## Orchestrer et contrôler

<span id="local-orchestration-and-review"></span>
### Orchestration et revue en local

Un Agent local intervient dans le répertoire source de l'application en quatre temps :

1. **Formuler le besoin** : décrivez en langage naturel, depuis le répertoire source, la validation à créer ou à modifier.
2. **Générer et tester** : l'Agent crée ou met à jour les fichiers du circuit, exécute les vérifications et traduit chaque règle métier en test automatisé. En cas d'ambiguïté, il pose ses questions avant d'interpréter.
3. **Prévisualiser et relire** : examinez le formulaire et le flux dans l'application locale, puis vérifiez deux points dans la réponse de l'Agent et dans la pull request :
   - **Diff** : les modifications restent limitées à la validation ciblée, avec des champs, étapes, conditions et intervenants exacts. Portez une attention particulière aux nouvelles lectures ou écritures sur les données métier.
   - **Résultats des tests** : chaque règle métier dispose de son test et tous les tests passent.
4. **Livrer et activer** : fusionnez les modifications et déployez-les via la [livraison via Git](versions.md#git-delivery), puis laissez un administrateur vérifier et activer la version dans l'environnement cible.

Si le diff de code est difficile à lire directement, demandez à l'Agent de le résumer :

```prompt
Résume cette modification en termes métier simples et, pour chacune de mes exigences, indique quel test la couvre et quel a été son résultat.
```

### Orchestration et revue en ligne

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

L'Agent en ligne est accessible depuis trois points d'entrée de l'interface d'administration :

- **Créer une validation** : cliquez sur **Describe it to the Agent** dans l'onglet **Flows** de la gestion des validations.
- **Modifier une validation** : cliquez sur **Ask Agent** dans le concepteur ; il connaît automatiquement le circuit et la version ouverts.
- **Compléter des champs** : cliquez sur **Complete with Agent** sous **Form fields** pour renseigner les libellés traduits, textes d'options et styles d'affichage des champs existants.

![Demande à l'Agent en ligne dans la gestion des validations pour créer une validation d'achat d'équipement ; le panneau liste ce qu'il peut et ne peut pas faire](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-create-request-20261225.webp)

Une fois la modification terminée, l'Agent indique ce qui a été mis à jour, si les vérifications ont réussi et comment des jeux de données types traversent le flux :

![Réponse de l'Agent présentant les résultats des tests, les valeurs par défaut ajustables et les étapes de reprise par un humain](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-reply-20261225.webp)

Vérifiez ensuite le résultat dans le concepteur en trois étapes (en prenant pour exemple le brouillon V2 de la note de frais) :

1. **Vérifier la version et le flux** : assurez-vous que le numéro de version correspond à la réponse de l'Agent (①), que la condition et le montant respectent votre demande (②) et passez en revue chaque étape marquée `Changed` (③).

   ![Un brouillon V2 dans le concepteur, avec le numéro de version, la condition de montant et l'étape de cosignature financière mis en évidence](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-version-20261226.webp)

2. **Vérifier les résultats des tests** : ouvrez **More actions › Test results**, cliquez sur **Run tests**, puis confirmez qu'aucun test n'a échoué (①) et que chaque règle est couverte (②).

   ![La boîte de dialogue des résultats de tests, indiquant le nombre de tests réussis et la liste des cas vérifiés](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-tests-20261226.webp)

3. **Vérifier le résumé des changements** : cliquez sur **Use this version** et contrôlez les résultats des tests (①), les différences par rapport à la version active (②) ainsi que les données métier lues ou écrites (③) avant de confirmer.

   ![La boîte de confirmation avant d'utiliser la V2, mettant en évidence les résultats de tests, le résumé des changements et les accès aux données](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-changes-20261226.webp)

Confirmez pour activer la version si tout est exact ; sinon, annulez et poursuivez les ajustements avec l'Agent.

<span id="online-agent-permissions-and-limits"></span>
## Permissions et limites de l'Agent en ligne

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

L'Agent en ligne agit en votre nom et ne dépasse jamais vos propres droits. En complément de vos permissions utilisateur, un administrateur doit sélectionner **Custom scope** sous **Action permissions** de l'Agent et lui accorder les droits nécessaires :

| Action souhaitée | Permissions à sélectionner |
| --- | --- |
| Consulter les validations et versions | View approval flows |
| Créer et modifier des flux | View approval flows, Manage approval flows |
| Ajuster uniquement les intervenants | View approval flows, Configure approval participants |

> [!NOTE]
> Avec « Follow current user (business operations only) », l'Agent ne dispose d'aucune permission de gestion des validations et ne peut même pas consulter les flux. « Manage approval flows » équivaut à une permission d'administrateur système et ne doit être accordée qu'aux administrateurs système.

Les actions à haut risque suivantes restent strictement réservées à un utilisateur humain ; l'Agent fournit alors un lien vers la page appropriée :

- Activer une version, ou activer et désactiver un circuit de validation.
- Importer une validation, ou supprimer une validation ou une version.
- Consulter ou traiter les demandes soumises par d'autres personnes, ou exécuter une passation de tâches.

L'édition en ligne comporte également les limites suivantes :

- Avant de modifier la version en cours d'utilisation, l'Agent demande s'il faut la dupliquer dans une nouvelle version, basculer vers une autre version ou désactiver la validation au préalable.
- Une version ayant déjà reçu une demande n'est plus modifiable ; dupliquez-la pour travailler sur la copie.
- Les images et autres fichiers binaires ne peuvent ni être lus ni être générés.
- Chaque opération s'exécute au maximum 10 secondes ; découpez les changements volumineux en plusieurs demandes.

## Prompts types de référence

Les exemples ci-dessous portent sur une validation d'achat d'équipement. Avec l'Agent en ligne, ouvrez d'abord la validation concernée dans le concepteur avant d'envoyer les prompts de suivi.

| Scénario | Exemple de prompt | Résultat attendu et remarques |
| --- | --- | --- |
| Créer une validation | Crée une validation d'achat d'équipement. Le demandeur renseigne le nom de l'article, la quantité, le montant total, la date souhaitée et le motif, et peut joindre des devis. Le rôle responsable de département valide d'abord, puis le rôle finance. Une fois la demande approuvée, mets l'équipe achats en copie. | Génère une validation complète avec champs de formulaire, deux étapes de validation séquentielles, une étape de copie et des tests de base. |
| Ajouter une étape pour les gros montants | Pour les achats dépassant 50 000 au total, ajoute une validation par la direction générale après la finance. Garde le flux inchangé jusqu'à 50 000 inclus. | Ajoute une branche sur le montant et l'étape direction générale, avec des tests aux bornes en dessous, exactement égal et au-dessus de 50 000. |
| Faire valider par le chef de département (Pro) | Modifie la première étape afin que le responsable du département du demandeur valide. Si ce département n'a pas de responsable, remonte dans la hiérarchie des départements. | Résout le responsable à partir du département principal du demandeur et remonte si le poste est vacant. Configuré dans l'application via l'Agent en ligne ; nécessite le plugin départements. |
| Définir des permissions par champ | Autorise la finance à modifier le montant total et à ajouter des pièces jointes lors de sa validation. Le responsable de département et la direction générale sont en lecture seule. Masque le motif à l'équipe achats lorsqu'elle est mise en copie. | Configure les permissions masqué, lecture seule et modifiable par étape. Tous les membres d'une même étape partagent la même visibilité ; l'Agent propose de scinder l'étape si les vues diffèrent. |
| Mettre à jour des données métier après validation (Pro) | Lorsqu'un achat est approuvé, déduis son montant du budget du département demandeur. Ne touche pas au budget en cas de rejet ou d'annulation. | Génère un hook de données métier pour déduire le budget à l'approbation, ou liste les prérequis développeur si la table de budget n'existe pas. Voir [Hooks et événements de notification](../../../core/using-plugins/approvals/hooks.md). |
| Diagnostiquer pourquoi une version ne peut pas être utilisée | Pourquoi cette version de la validation d'achat d'équipement ne peut-elle pas encore être utilisée ? Liste ce qui manque et où le renseigner. | L'Agent en ligne inspecte la version de l'environnement actif ; l'Agent local vérifie les fichiers du dépôt. Pour les intervenants manquants, voir [Intervenants dans plusieurs environnements](versions.md#handlers-in-several-environments). |

## Documentation associée

- Ajuster visuellement les champs, permissions de nœud et notifications : [Concepteur de flux](designer.md)
- Gérer les versions, la livraison via Git et les intervenants par environnement : [Versions et mises en ligne](versions.md)
- Configurer les permissions de validation, la passation des tâches et les notifications par défaut : [Gestion des validations](manage.md)
