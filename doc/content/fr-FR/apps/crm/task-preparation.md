---
title: "Préparation des tâches"
description: "L’agent Task preparation aide les commerciaux à préparer un appel, une réunion ou une visite, puis structure le compte rendu de la tâche lorsqu’elle est terminée."
---

L’agent **Task preparation** aide les commerciaux à préparer des tâches telles que des appels, des réunions ou des visites. Il lit le lead, l’opportunité ou l’entreprise liés à la tâche : ses tâches, commentaires, interlocuteurs, e-mails et messages WhatsApp. Il n’effectue aucune recherche sur le web.

![Une tâche accompagnée de la carte de préparation de l’agent Task preparation](https://static-docs.nocobase.com/v3/apps/crm/task-preparation.webp)

## Quand il s’exécute

Lorsque **The daily check** est activé, l’agent prépare chaque matin les tâches du jour qui n’ont pas commencé, disposent d’un horaire défini et sont liées à un lead, une opportunité ou une entreprise, à raison d’une seule fois par tâche. Le responsable ou les participants de la tâche peuvent également cliquer à tout moment sur **Run Task preparation** depuis la tâche. Pour l’interrupteur correspondant, voir [Gérer les agents](agents.md#automatic-triggers).

## Carte de préparation

La carte de préparation contient **Points to cover**, **To ask**, **People**, **To bring**, **Risks** ainsi que l’actualité récente de l’entreprise. Seuls le responsable et les participants de la tâche peuvent la consulter. Elle attend également sur la page [To decide](inbox.md) du responsable.

Elle ne modifie rien tant que vous n’avez pas cliqué sur **Write into the task**. Les points à aborder et les éléments à apporter sont alors ajoutés sous « To prepare » dans la description de la tâche, et les questions sous « To ask ». Ce que vous avez rédigé vous-même reste intact.

## Structurer le résultat de la tâche

Lorsque vous terminez une tâche, le bouton **AI organise** dans la zone de compte rendu transforme vos notes brutes en un résultat structuré ; voir [Tâches](tasks.md#complete-a-task).

La méthode elle-même est définie dans le [skill](agents.md#skills) `task-preparation`.
