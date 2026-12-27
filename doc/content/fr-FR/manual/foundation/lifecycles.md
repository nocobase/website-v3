---
title: Cycles de vie des enregistrements
metaDescription: Déclarez des machines à états d'enregistrements, des gardes de transition, des branchements conditionnels, des déclencheurs temporels, des sous-flux parallèles et l'isolation de versions dans NocoBase.
---

Les **cycles de vie des enregistrements** (**Record lifecycles**) gouvernent la manière dont vos enregistrements métier — commandes, demandes d'achat, tickets, contrats — progressent d'étape en étape et se coordonnent entre équipes. Chaque état, transition autorisée, condition de garde et déclencheur temporel est déclaré dans le code applicatif afin que l'interface utilisateur, les tâches planifiées, les agents métier et les API appliquent exactement les mêmes règles et consignent chaque étape.

## Capacités clés

NocoBase embarque un moteur de cycle de vie mono-enregistrement dans son socle open source, ainsi que la coordination de sous-processus parallèles à partir de l'édition Professional :

![Tiroir de détail d'une commande client affichant l'historique des transitions de cycle de vie de Draft à Shipped en passant par In approval et Approved, avec l'acteur, l'horodatage et la note à chaque étape](https://static-docs.nocobase.com/v3/manual/foundation/lifecycle-order-detail-v2.webp)

| Capacité | Ce qu'elle apporte |
| --- | --- |
| **Machine à états et gardes de concurrence** | Déclarez les étapes, les transitions valides et les vérifications préalables (qui peut agir et quels champs sont requis). Les actions concurrentes sur un même enregistrement n'autorisent qu'une seule transition valide |
| **Branchements et effets post-commit** | Aiguillez les enregistrements selon des champs comme le montant ou la catégorie ; déclenchez les notifications ou synchronisations externes uniquement après validation de la transaction en base, avec réessais automatiques |
| **Déclencheurs temporels** | Déclarez vos règles d'échéance directement dans la définition du cycle de vie (par exemple, relancer les commerciaux 7 jours après expédition et escalader à la finance à 30 jours) sans script cron séparé |
| **Définitions versionnées et historique** | Mettre à jour une définition ne perturbe jamais les enregistrements déjà en cours — ils terminent sur la version avec laquelle ils ont démarré, et chaque transition est journalisée |
| **Sous-flux parallèles (Pro+)** | Découpez les étapes complexes en cycles de vie enfants indépendants (revue juridique, contrôle financier, exécution logistique), résolvez le parent selon votre règle (tous, au moins un ou seuil) et gérez l'annulation collaborative ainsi que la reprise sur panne |

## Frontières avec les validations et les tâches planifiées

- **Cycles de vie des enregistrements** : machine à états complète et sous-flux parallèles de la création de l'enregistrement jusqu'à sa clôture.
- **Validations (Approvals)** : étapes de revue humaine sur un enregistrement (séquentielle, unanime, premier valideur, délégation, copie) ; une validation peut constituer une étape au sein d'un cycle de vie.
- **Tâches planifiées** : traitements par lots ou synchronisations récurrentes (comme un rapprochement quotidien) ; voir [Tâches planifiées](schedules.md).

## Demander à votre agent de code d'ajouter un cycle de vie

Les cycles de vie ne reposent pas sur un écran d'administration figé : votre agent de code les déclare dans le code via les Skills et affiche les indicateurs de statut, les actions disponibles et l'historique des transitions directement sur votre page de détail métier :

```prompt
Ajoute un cycle de vie pour les Commandes clients (Sales Orders) :
- Étapes : Brouillon, En attente de validation, Approuvée, Expédiée, Payée, Terminée, plus l'annulation avant expédition.
- Les commandes dépassant 100 000 $ nécessitent d'abord une validation. Si une commande reste impayée 7 jours après expédition, relance le commercial chaque jour ouvré à 9 h ; à 30 jours, réaffecte-la au responsable financier.
- Affiche l'étape en cours, les actions autorisées et l'historique complet des transitions sur la page de détail de la commande.
```

Pour les sous-flux parallèles inter-départements (Pro+), décrivez simplement les branches parallèles et la règle de résolution :

```prompt
Lorsqu'un bon de commande est soumis, lance en parallèle les sous-flux Revue juridique et Revue financière, chacun pouvant demander des révisions et soumettre à nouveau de manière indépendante.
Fais avancer le bon de commande dès que les deux réussissent ; si l'un échoue ou si le bon de commande est retiré, annule l'autre branche et affiche le graphe d'exécution ainsi que l'avancement des branches sur la page de détail.
```

## Documentation associée

- Tâches récurrentes en arrière-plan et files d'attente : [Tâches planifiées](schedules.md)
- Alertes multicanales lors des transitions : [Notifications](notifications.md)
- Références développeur : [Développer › Workflows métier](../../core/developing-apps/lifecycle.md) · [Coordination de cycles de vie](../../core/using-plugins/collaboration/lifecycle-coordination.md)
