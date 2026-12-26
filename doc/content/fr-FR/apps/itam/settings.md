---
title: "Paramètres métier"
description: "Les paramètres métier de NocoITAM pour les administrateurs : devise, fuseau horaire, langue de travail de l’IA, valideurs, seuils de rappel et règles de numérotation, ainsi que l’emplacement des autres paramètres."
---

La page **System settings › Business settings** adapte NocoITAM au fonctionnement de votre entreprise ; les modifications s’appliquent à tous les utilisateurs. L’icône d’engrenage en haut à droite ouvre **System settings**. Les paramètres métier comportent quatre onglets : **General**, **Reminder thresholds**, **Numbering rules** et **MDM**. Par défaut, les rôles **IT Asset Manager** et **IT Support** peuvent tous deux les consulter et les modifier.

<span id="general"></span>
## Général

![L’onglet General des paramètres métier](https://static-docs.nocobase.com/v3/apps/itam/settings.webp)

| Paramètre | Effet |
| --- | --- |
| **Currency** | Devise par défaut des nouvelles fiches, sous forme de code devise tel que `CNY` ou `USD` |
| **Time zone** | Les tâches planifiées s’exécutent dans ce fuseau horaire, et l’IA s’y réfère pour connaître la date du jour ; saisissez un nom de fuseau horaire tel que `Asia/Shanghai` |
| **Date format** | Format d’affichage des dates, par exemple `YYYY-MM-DD` |
| **AI working language** | Langue utilisée par l’IA pour ses travaux en arrière-plan : Follow the system default, 中文（简体） ou English. Consultez [Langue de travail de l’IA](agents.md#ai-working-language) |

Les valeurs initiales dépendent de la langue par défaut du système : CNY et heure de Shanghai pour le chinois, dollar américain et heure de l’Est des États-Unis pour les autres langues.

<span id="who-may-approve"></span>
### Qui peut valider

Les paramètres **Who may approve purchases** et **Who may approve disposals** déterminent quels valideurs un demandeur peut sélectionner lors d’une soumission pour validation. Vous pouvez les définir par **Roles**, par **People**, ou les deux (remplir l’une des deux conditions suffit) ; si aucun des deux n’est renseigné, toute personne disposant de la permission de validation peut être choisie. Par défaut, le rôle sélectionné est **IT Asset Manager**.

La carte répertorie les valideurs actuellement sélectionnables. Un valideur doit disposer d’un compte actif et de la permission de validation. Une modification ne s’applique qu’aux demandes créées par la suite ; les demandes existantes, brouillons compris, conservent le périmètre défini au moment de leur création.

<span id="reminder-thresholds"></span>
## Seuils de rappel

Durées et ratios utilisés par les rappels et les indicateurs du [Workbench](workbench-and-reports.md#needs-attention) :

| Paramètre | Valeur par défaut | Effet |
| --- | --- | --- |
| **Warranty expiry notice** | 30 | Nombre de jours avant la fin d’une garantie à partir duquel les rappels démarrent |
| **Perpetual maintenance expiry notice (days)** | 30 | Nombre de jours avant l’expiration de la maintenance d’une licence perpétuelle à partir duquel les rappels démarrent |
| **Subscription expiry notice (days)** | 7 | Nombre de jours avant le renouvellement ou l’expiration d’un abonnement à partir duquel les rappels démarrent |
| **Idle stock threshold** | 90 | Nombre de jours qu’un équipement peut passer en stock avant d’être considéré comme inutilisé |
| **Audit overdue threshold** | 365 | Nombre de jours sans audit au-delà duquel un équipement déclenche un rappel |
| **Idle seat ratio** | 30% | Lorsque la proportion de licences non attribuées dépasse ce seuil, la licence est considérée comme inutilisée |
| **Default stock minimum** | 5 | Seuil minimal par défaut d’une nouvelle fiche de stock |
| **Days to ready a joiner’s device** | 3 | Nombre de jours nécessaires après la restitution ou la livraison d’un équipement pour l’effacer, installer le système et l’étiqueter ; le suivi des arrivées s’en sert pour évaluer si le délai est suffisant |
| **Purchase lead time (days)** | 7 | Délai en jours entre la commande et la livraison ; la date limite de commande en cas de manque pour une arrivée est calculée à rebours à partir de ce délai |

## Règles de numérotation

Définissez les paramètres **Prefix**, **Width** et **Start** pour les numéros d’équipements, de bons de commande, de mises au rebut et de réparations. Les préfixes par défaut sont `DE-`, `PO-`, `DP-` et `RP-`, sur 6 chiffres à partir de 1, par exemple `DE-000001`.

**Start** correspond au numéro minimal suivant ; le diminuer ne réinitialise pas la séquence.

## MDM

Connectez Intune et Jamf Pro et configurez les règles de revue ; consultez [Connecter Intune et Jamf](device-sync.md).

## Où trouver les autres paramètres

| Élément à configurer | Emplacement |
| --- | --- |
| Membres, rôles et permissions | **Users** et **Roles & permissions** dans **System settings** ; consultez [Rôles et permissions](roles-and-permissions.md) |
| Services de modèles, skills, consignes métier et consommation | **AI** dans **System settings** ; consultez [Agents](agents.md) |
| Interrupteurs des agents, modèles, skills et instructions, ainsi que le champ **Ask box at the bottom of pages** | La [page Agents](agents.md#the-agents-page) dans le menu |
| Canaux de notification, modèles et journal d’envoi | **Notifications** dans **System settings** ; consultez [Inbox](inbox.md#inbox) |
| Désactiver les validations ou débloquer une demande bloquée | **Approvals** dans **System settings** ; consultez [Validation des bons de commande](purchases.md#manage-approvals) |
| Thème, logo et style de l’interface | **Appearance** dans **System settings** |
| Suivre l’exécution des tâches planifiées | **Schedules** dans **System settings** |

NocoITAM intègre quatre tâches métier planifiées qui ne nécessitent aucune configuration :

| Tâche | Planification | Rôle |
| --- | --- | --- |
| **Device sync** | Tous les jours à 01 h 30 | Récupère la liste des équipements depuis les plateformes MDM connectées et associe les équipements du registre des actifs par numéro de série |
| **People employment status update** | Tous les jours à 01 h 50 | Active les nouveaux collaborateurs dont la date d’entrée est atteinte et marque comme sortants les collaborateurs dont la date de départ est atteinte |
| **Asset daily maintenance** | Tous les jours à 02 h 00 | Met à jour les dates d’expiration des abonnements à renouvellement automatique, libère les réservations expirées et envoie les notifications de prêts en retard |
| **Asset monthly depreciation** | Le 1er de chaque mois à 03 h 00 | Recalcule la valeur nette comptable et l’amortissement cumulé de chaque équipement selon sa méthode d’amortissement |
