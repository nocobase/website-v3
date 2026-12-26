---
title: "Tâches"
description: "Planifiez vos appels, réunions et autres actions dans NocoCRM, consultez-les en liste ou en calendrier, recevez des rappels et consignez le résultat."
---

Une tâche représente une action qu’un membre de l’équipe doit réaliser : un appel, une réunion, une démonstration, un devis. Elle peut être liée à un lead, une entreprise ou une opportunité, et vous en consignez le résultat une fois terminée.

![La liste des tâches, regroupée en Overdue, Today et Tomorrow and later](https://static-docs.nocobase.com/v3/apps/crm/tasks.webp)

## Planifier une tâche

Une tâche créée depuis l’onglet **Tasks** d’une fiche est liée à cette fiche. Une tâche liée à une opportunité apparaît également sur la fiche de l’entreprise correspondante. Une tâche ne peut pas être liée à la fois à un lead et à une entreprise ou une opportunité. Les **Participants** désignent les collègues qui prennent part à la tâche, et non les interlocuteurs côté client.

Une tâche assortie d’un horaire envoie un rappel à son responsable et aux participants avant son début, 30 minutes à l’avance par défaut ; un administrateur peut modifier ce délai dans [Délais](settings.md#time-limits). Une tâche comportant uniquement une date ne génère pas de rappel. Une tâche est en retard dès que son horaire est dépassé, selon le fuseau horaire métier.

<span id="complete-a-task"></span>
## Terminer une tâche

Lorsque vous terminez une tâche, renseignez le champ **Result** : comment s’est déroulé l’échange, ce que le client a dit, ce qui a été convenu. **AI organise** peut structurer des notes prises à la volée pour rédiger ce compte rendu. Lorsque la tâche est liée à un lead ou une opportunité, vous pouvez cocher une option afin que l’Agent de suivi correspondant réexamine la fiche après l’enregistrement.

L’annulation d’une tâche avertit ses participants. Une tâche terminée ou annulée peut être rouverte.

## Ce qui compte comme un contact

Une tâche terminée, un commentaire ou un échange d’e-mails ou de messages WhatsApp compte comme un contact avec le client : un nouveau lead passe alors à Working, et le compteur de jours sans contact sur les leads, opportunités et entreprises repart de zéro. La simple planification d’une tâche ne compte pas. Consignez un appel ou une réunion déjà passés sous forme de commentaire ou de tâche terminée.

## Préparer une tâche avec l’IA

L’Agent Task preparation peut préparer une tâche pour vous : points à aborder, questions à poser, personnes impliquées, supports à apporter et risques potentiels. Consultez [Task preparation](task-preparation.md).
