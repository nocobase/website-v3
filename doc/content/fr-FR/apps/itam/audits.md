---
title: "Audits"
description: "Créez des tâches d’audit dans NocoITAM par emplacement, département ou catégorie, vérifiez les équipements un par un, puis traitez chaque équipement en écart, introuvable ou non enregistré."
---

Une tâche d’audit vérifie que les équipements inscrits au registre des actifs correspondent à ce qui se trouve réellement sur site. Les audits portent uniquement sur les équipements ; les écarts de quantité sur les accessoires, consommables et composants se corrigent via [Adjust quantity](stock.md#stock-and-locations) sur la fiche de stock. Par défaut, la liste **Audits** s’affiche en vue kanban avec une colonne par statut : Not started, In progress, To handle, Completed et Cancelled.

**Créer une tâche d’audit.** Dans la liste **Audits**, sélectionnez **New audit task**, saisissez un nom, le responsable, les exécutants (au moins un) et la date prévue, puis définissez le **Scope** : filtrez par emplacement, département, catégorie ou équipements précis, avec au moins un critère. La fenêtre indique le nombre d’équipements inclus dans le périmètre. Le responsable supervise l’ensemble de la tâche (par défaut son créateur) ; les exécutants sont les personnes qui effectuent concrètement le comptage.

**Démarrer l’audit.** Au démarrage, le système génère les éléments d’audit à partir du périmètre tel qu’il est à cet instant, et ce périmètre ne peut plus être modifié. Les exécutants sont notifiés dans l’[Inbox](inbox.md#inbox), et la tâche apparaît dans la colonne **Auditing** de leur [Poste de travail](workbench-and-reports.md#workbench) ainsi que de celui du responsable.

**Effectuer le comptage.** Dans **Audit items**, vérifiez les équipements un par un en les recherchant par numéro, nom ou numéro de série, et choisissez un résultat pour chacun :

| Résultat | Quand le sélectionner |
| --- | --- |
| **Matched** | L’équipement est présent, et son emplacement, son attribution et son statut correspondent tous au registre des actifs |
| **Difference** | L’équipement est présent, mais son emplacement, son attribution ou son statut diffère du registre des actifs. Saisissez ce que vous avez constaté sur place ; au moins une valeur doit différer du registre |
| **Not found** | L’équipement n’a pas pu être trouvé sur site |

Si vous trouvez sur site un équipement qui ne figure pas dans le registre des actifs, enregistrez-le avec **Add unregistered device**. L’avancement du comptage s’affiche au-dessus de la liste, et vous pouvez filtrer par éléments comptés, non comptés et par type de résultat.

**Clôturer l’audit.** Le bouton **Finish count** n’apparaît qu’une fois tous les équipements vérifiés. S’il n’y a aucun écart, la tâche est immédiatement clôturée ; en présence d’écarts, elle passe en statut « To handle » et vous les traitez un par un :

| Écart | Comment le traiter |
| --- | --- |
| **Difference** | **Update to what was counted** : applique à la fiche de l’équipement l’emplacement, l’attribution et le statut relevés |
| **Not found** | **Mark lost** : l’équipement passe au statut perdu et pourra être remis en stock s’il est retrouvé |
| **Unregistered** | **Register** : crée une fiche d’équipement pour cet appareil |

Vous pouvez également choisir **Leave as is** pour n’importe quel écart. Lorsque les écarts sont nombreux, sélectionnez **Explain the differences** : Asset Steward les regroupe selon leur cause la plus probable (changement de bureau, mauvais utilisateur enregistré, en réparation, non restitué par un collaborateur sortant, réellement perdu, etc.) et propose une action pour chacun. Une fois tous les écarts traités, la tâche est clôturée et chaque équipement audité enregistre la date de cet audit.

Les équipements qui n’ont pas été audités depuis un certain nombre de jours apparaissent dans « Devices not audited for N days » sous **Needs attention** ; ce nombre de jours se règle dans les [seuils de rappel](settings.md#reminder-thresholds). Le taux de couverture et les écarts de chaque audit figurent dans **Audit results** sous [Rapports](workbench-and-reports.md#reports).
