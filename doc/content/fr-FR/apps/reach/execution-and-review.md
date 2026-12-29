---
title: Exécution et relecture
description: Choisissez une procédure et lancez l’agent, relisez ce qu’il livre, demandez des modifications et reprenez après l’échec d’une exécution ou d’une publication.
---

L’agent suit les étapes définies par la procédure et s’arrête à chaque étape qui demande une relecture. Les modifications du site et les articles ne sont publiés qu’après votre approbation.

## Choisir une procédure

Ouvrez une tâche à faire, vérifiez le cahier des charges que recevra l’agent et confirmez :

- **Procédure** : NocoReach en recommande une d’après le contenu de la tâche, et vous pouvez en choisir une autre dans la liste. Cliquez sur **Voir les étapes** pour savoir ce que fera l’agent et où vous relirez ; consultez [Procédures](playbooks.md).
- **Pages à modifier** : choisies dans le contenu de votre site. Une tâche peut porter sur plusieurs pages.
- **Les modifications vont vers** : le dépôt du code source du site ou une [destination de publication](publishing-targets.md) comme le CMS de votre blog.
- **Agent** : l’agent par défaut du projet, sauf si vous en choisissez un autre pour cette tâche dans **Propriétés**.

![Une tâche avant son démarrage, avec son cahier des charges, sa procédure et les pages à modifier](https://static-docs.nocobase.com/v3/apps/reach/en/task-start.webp)

Pour ajouter une demande, laissez un message à l’agent dans **Activité**, par exemple « Ne modifie que la version anglaise. »

## Démarrer et arrêter

Cliquez sur **Démarrer** et la tâche passe à **En cours**. Si aucun [environnement d’exécution](agents.md#runtimes) n’est en ligne, elle attend dans la file et démarre dès qu’il y en a un.

Pendant l’exécution, vous pouvez suivre l’avancement de l’agent et l’arrêter à tout moment. Ensuite, relancez l’étape ou choisissez **Changer de procédure** et repartez du début. La procédure ne peut plus être changée une fois la tâche publiée.

L’ordre des étapes est indicatif. Si l’agent ne peut pas réaliser une étape, faites-la vous-même, saisissez le résultat et poursuivez.

## Relire les résultats

Lorsqu’une tâche passe à **À confirmer**, son responsable est prévenu. Ouvrez-la et relisez selon ce qui a été livré :

- **Documents** : rapports de recherche, plans, brouillons de réponses à la communauté, etc. Cliquez sur **Modifier directement** pour les changer vous-même, puis sur **Accepter**.
- **Modifications du site** : le contenu de chaque page avant et après, avec des liens vers l’aperçu et la PR. Une fois votre approbation donnée, NocoReach fusionne la PR et vérifie que les modifications apparaissent sur le site en ligne.
- **Articles** : modifiés directement dans la carte de relecture ; consultez [Articles](articles.md).

![Relecture de modifications du site, avec le contenu avant et après et les résultats des vérifications automatiques](https://static-docs.nocobase.com/v3/apps/reach/en/review-page.webp)

![Relecture d’un document, que vous pouvez accepter, renvoyer avec des demandes ou modifier directement](https://static-docs.nocobase.com/v3/apps/reach/en/review-document.webp)

Les brouillons de réponses à la communauté sont affichés séparément pour chaque publication. Copiez-en un et répondez dans le fil d’origine.

## Demander des modifications

Cliquez sur **Demander des modifications** et dites ce qui ne convient pas et ce que vous souhaitez ; l’agent livre une nouvelle version. Les versions et demandes précédentes sont conservées, ce qui permet de les comparer ou de les restaurer.

Si vous découvrez un problème après la mise en ligne d’une modification du site, vous pouvez l’annuler sur la page de la tâche : NocoReach ouvre une PR qui rétablit l’état précédent.

<span id="retry-after-a-failure"></span>
## Réessayer après un échec

Lorsqu’une exécution ou une publication échoue, la page de la tâche indique la raison et la marche à suivre. Cas fréquents :

| Raison | Que faire |
| --- | --- |
| L’environnement d’exécution est hors ligne | Démarrez le Runner sur cet ordinateur |
| L’outil de code n’est pas connecté, ou son quota est épuisé | Connectez-vous, attendez le renouvellement du quota ou utilisez un autre agent |
| Aucun droit sur le dépôt | Connectez-vous à GitHub sur cet ordinateur avec un compte qui y a accès |
| La PR ne peut pas être fusionnée | Résolvez le conflit ou la vérification en échec et réessayez, ou demandez à l’agent de mettre à jour les modifications |
| Quelqu’un d’autre a modifié l’article dans le CMS | Comparez les différences, choisissez la version à garder et relisez de nouveau |

![Une tâche dont la publication a échoué, avec la raison et les options pour réessayer ou la marquer comme publiée manuellement](https://static-docs.nocobase.com/v3/apps/reach/en/task-failure.webp)

Cliquez ensuite sur **Réessayer**. La tâche reprend à l’étape en échec, sans refaire les étapes terminées. Vous pouvez aussi laisser un message à l’agent pour expliquer ce qui s’est passé, ou faire l’étape vous-même et la marquer comme terminée manuellement.
