---
title: "Mises au rebut"
description: "Demandez la mise au rebut d’un ou de plusieurs équipements dans NocoITAM, exécutez-la après validation et consignez le destinataire, les recettes et coûts, ainsi que l’effacement des données."
---

Une mise au rebut sort des équipements du registre des actifs après validation : destruction, vente, don, restitution au bailleur ou passage en perte. Les mises au rebut concernent uniquement les équipements ; les composants installés dans un équipement et les licences qui lui sont attribuées sont récupérés automatiquement dès que la mise au rebut est validée. Par défaut, la liste **Disposals** s’affiche en vue kanban avec une colonne par statut : Draft, Pending approval, Approved, Rejected et Executed.

**Créer une mise au rebut.** Sur la fiche d’un équipement, sélectionnez **Request disposal** pour mettre au rebut cet appareil seul ; pour mettre au rebut plusieurs équipements en même temps, sélectionnez **New disposal request** dans la liste **Disposals** et ajoutez-les. Lorsqu’une [réparation](repairs.md) se conclut par la décision de ne pas réparer, vous pouvez également lancer directement une mise au rebut depuis celle-ci.

| Champ | Contenu |
| --- | --- |
| **Owner** | Le membre de l’équipe IT qui suit la mise au rebut ; par défaut son créateur |
| **Reason** | End of life, Damaged beyond repair, Uneconomical to repair, Insufficient performance, Lost, Lease ended, Other |
| **Devices to dispose of** | Les équipements à mettre au rebut (au moins un) |
| **Method** | Scrap, Sale, Donation, Return to lessor, Loss write-off, Other |
| **Recipient** | Choisissez un fournisseur ou saisissez le nom d’un autre destinataire |
| **Data wipe** | Wiped, Not wiped ou Not required ; en cas d’effacement, précisez également le procédé : Format, Secure erase ou Physical destruction |

Sélectionnez **Disposal diagnosis** : Asset Steward met en forme votre description, renseigne le motif, la méthode et l’effacement des données, et signale les équipements qui ne devraient pas encore être mis au rebut, par exemple ceux qui sont encore sous garantie, conservent une valeur comptable élevée ou sont en location. Si un équipement est toujours géré par Intune ou Jamf, le formulaire vous rappelle de l’effacer ou de le verrouiller à distance dans le MDM au préalable.

**Validation.** Vous pouvez enregistrer la mise au rebut en brouillon ou choisir un valideur et cliquer immédiatement sur **Submit for approval**. La validation fonctionne comme pour les bons de commande : vous choisissez un valideur, l’[Approval assistant](approval-review.md) lui prépare une recommandation et un commentaire, puis il sélectionne **Approve** ou **Reject** (un commentaire est obligatoire en cas de refus) ; consultez [Validation des bons de commande](purchases.md#approval). Une mise au rebut en attente de validation doit être retirée avec **Withdraw** avant de pouvoir être modifiée, ce qui la remet en brouillon ; une demande refusée peut être modifiée puis renvoyée avec **Resubmit for approval**.

Une fois la demande validée, les équipements concernés passent au statut **Pending disposal** et ne peuvent plus être attribués, tandis que leurs composants et licences sont récupérés automatiquement. À ce stade, seuls le destinataire et l’effacement des données restent modifiables.

**Exécuter la mise au rebut.** Lorsque les équipements ont effectivement été remis au destinataire, sélectionnez **Execute disposal**, puis renseignez la date de mise au rebut, les recettes, les frais, la personne qui l’a exécutée (vous par défaut) et le traitement final des données. Vous pouvez téléverser le certificat de recyclage ou de destruction des données : l’IA renseigne le destinataire, la date, les montants et la méthode d’effacement, et compare les numéros de série du certificat avec ceux des équipements de la demande. Une fois exécutée, la mise au rebut fait passer les équipements au statut **Disposed** et les verrouille définitivement en lecture seule.

La mise au rebut est exécutée par le demandeur ou par le valideur. Les mises au rebut en attente de validation et en attente d’exécution apparaissent dans les colonnes **To approve** et **Disposing** du [Poste de travail](workbench-and-reports.md#workbench).
