---
title: "Réparations"
description: "Créez des réparations d’équipements dans NocoITAM, enregistrez les devis fournisseurs pour arbitrer entre réparation et remplacement, puis, une fois la réparation terminée, remettez l’équipement dans son statut précédent ou passez-le en attente de mise au rebut."
---

Une réparation retrace le parcours d’un équipement, depuis son envoi en réparation jusqu’à sa remise en état ou la décision de ne pas le réparer. Seuls les équipements peuvent être réparés ; les accessoires, consommables et composants ne disposent pas de suivi de réparation.

**Créer une réparation.** Depuis la fiche d’un équipement ou depuis la liste **Repairs**, sélectionnez **New repair**. Les équipements en service, en prêt ou en stock peuvent être envoyés en réparation ; dès la création de la réparation, l’équipement passe au statut **In repair**. Le haut du formulaire affiche la garantie de l’équipement, son âge, sa valeur comptable et son nombre de réparations ; un équipement sous garantie est orienté par défaut vers son fournisseur sous **Vendor warranty**.

Décrivez d’abord la panne, puis sélectionnez **Repair diagnosis** : Asset Steward met en forme la description de la panne, renseigne le type de panne et la méthode de réparation, et recommande de réparer, de faire inspecter d’abord ou de remplacer directement. S’il recommande un remplacement, vous pouvez sélectionner **Request disposal instead** pour ouvrir une demande de [mise au rebut](disposals.md). Le diagnostic nécessite un modèle d’IA ; vous pouvez également l’ignorer et remplir le formulaire vous-même :

| Champ | Contenu |
| --- | --- |
| **Kind of fault** | Screen, Keyboard / touchpad, Battery, Power / start-up, Storage, Network, System / software, Ports / peripherals, Physical damage, Other |
| **Repair method** | Vendor warranty, Sent out, Internal |
| **Vendor, Sent on, Expected back** | Où l’équipement est envoyé et quand il doit revenir |
| **Owner** | Le membre de l’équipe IT qui suit la réparation ; par défaut son créateur, modifiable par la suite |

**Enregistrer le devis.** Lorsque le fournisseur transmet son devis, sélectionnez **Record quote** sur la réparation et collez ou téléversez le devis : l’IA renseigne le montant et l’intervention proposée. Asset Steward compare le devis à la valeur comptable, à l’âge et au nombre de réparations de l’équipement, recommande de réparer, de remplacer ou de vérifier le devis au préalable, et justifie son avis. Vous choisissez alors :

- **Keep repairing** : la réparation se poursuit.
- **Dispose instead** : la réparation se clôture avec le statut « Disposed instead », l’équipement passe en attente de mise au rebut, et vous créez ensuite une mise au rebut pour cet appareil.

**Clôturer la réparation.** Au retour de l’équipement, sélectionnez **Complete repair**, consignez le résultat (Repaired, Unrepairable, Replaced ou Cancelled), le coût et les notes, puis choisissez la suite pour l’équipement : retour à son statut d’avant la réparation (son précédent utilisateur, son emprunteur ou le stock) ou passage en attente de mise au rebut. Vous pouvez téléverser le rapport de réparation ou la facture : l’IA remplit le résultat, le coût et les notes, et vous avertit si le document concerne un autre équipement.

C’est le responsable de la réparation qui la clôture. En cas d’absence ou de départ du responsable, les IT Asset Managers et les administrateurs peuvent également la clôturer. Les réparations en cours apparaissent dans la colonne **In repair** du [Poste de travail](workbench-and-reports.md#workbench) et indiquent le nombre de jours de retard dès que la date de retour prévue est dépassée.

Une réparation créée par erreur peut être supprimée, ce qui replace l’équipement dans son statut antérieur ; seuls les IT Asset Managers et les administrateurs peuvent supprimer des réparations. Les fiches de réparation sont synthétisées dans **Repairs** sous [Rapports](workbench-and-reports.md#reports), avec les taux de panne par modèle et les performances par fournisseur.
