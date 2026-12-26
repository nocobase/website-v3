---
title: "Leads"
description: "Créez et suivez vos leads dans NocoCRM, de New à Working, Nurturing, Invalid ou Converted, partagez-les via le vivier de leads et fusionnez les doublons."
---

Un lead est une piste commerciale qui n’a pas encore été vérifiée. Assurez-en le suivi jusqu’à le convertir en entreprise, contact et opportunité, ou décidez qu’il est invalide ou doit être mis en maturation.

![Le tableau des leads, avec les colonnes New, Working, Nurturing et Converted](https://static-docs.nocobase.com/v3/apps/crm/leads.webp)

## Créer un lead

Lors de la création d’un lead, vous pouvez coller un e-mail, une discussion ou des notes et laisser l’IA remplir le formulaire (consultez [Form capture](form-capture.md#new-lead)), ou le saisir vous-même. Conservez les propres mots du client dans **Original message** : les relances s’appuient dessus.

Un lead reprend également les [champs personnalisés](custom-fields.md) qu’un administrateur a ajoutés aux entreprises et aux contacts. Attribuer la fiche à un autre responsable nécessite la permission **Assign records to others** ; consultez [Rôles et permissions](roles-and-permissions.md).

## Suivre un lead

| Statut | Signification |
| --- | --- |
| **New** | Personne ne l’a encore contacté. |
| **Working** | Prise de contact en cours. Un lead passe automatiquement à Working lorsqu’une tâche associée est terminée, que quelqu’un ajoute un commentaire, ou que des e-mails ou messages WhatsApp sont échangés ; la simple planification d’une tâche ne compte pas. |
| **Nurturing** | Pas de besoin pour le moment ; à recontacter plus tard. |
| **Converted** | Converti en entreprise, contact et opportunité. Statut atteint uniquement en [convertissant le lead](#convert-a-lead). |
| **Invalid** | Ne fait plus l’objet d’un suivi, avec un **Invalid reason**. |

Consignez ce qui se passe avec le client sous forme de commentaire ou de tâche terminée : l’Agent [Lead follow-up](lead-follow-up.md) propose alors l’étape suivante à partir de ces éléments.

Lorsque vous acceptez la suggestion **Nurture** d’un suivi, une tâche de réexamen est planifiée en même temps : à la date mentionnée par le client, ou sinon après le nombre de jours défini dans [Délais](settings.md#time-limits) (90 par défaut). À son échéance, le passage quotidien relance de nouveau le lead. Passer manuellement un lead au statut Nurturing ne planifie aucun réexamen.

<span id="the-lead-pool"></span>
## Le vivier de leads

Les leads sans responsable se trouvent dans le vivier de leads, où tout membre de l’équipe commerciale peut les récupérer. Sélectionnez **Pool** au-dessus de la liste des leads pour n’afficher que ceux-ci.

![L’onglet Pool de la liste des leads, où chaque lead peut être récupéré](https://static-docs.nocobase.com/v3/apps/crm/lead-pool.webp)

- **Claim** : cliquez sur **Claim** dans la liste ou sur la fiche du lead pour vous l’attribuer. Il n’y a aucune limite de nombre. Une fois le lead récupéré, vous pouvez le modifier et en assurer le suivi.
- **Release to pool** : libérez un lead que vous ne pouvez pas suivre avec **Release to pool** en indiquant le motif ; celui-ci est consigné dans la chronologie. Une personne disposant de la permission **Assign records to others** peut libérer le lead de n’importe quel collègue, et son ancien responsable est averti. Les leads convertis ou invalides ne peuvent pas être libérés.
- **Assign** : une personne disposant de la permission **Assign records to others** peut attribuer directement un responsable à un lead du vivier, ou créer un lead sans responsable.

Lorsqu’un lead rejoint le vivier, les suggestions de l’IA en attente ne s’appliquent plus et les Agents n’en assurent plus le suivi tant que personne ne l’a récupéré.

### Remettre automatiquement les leads en sommeil dans le vivier

Lorsqu’un administrateur active **Stalled leads return to the lead pool** dans [Paramètres métier](settings.md#defaults), le système vérifie chaque jour à 08:30 les leads sans contact depuis plus longtemps que le seuil d’inactivité (7 jours par défaut) et sans aucune action planifiée, puis les renvoie dans le vivier. Le responsable est prévenu la veille : contacter le client ou planifier une tâche ce jour-là permet de conserver le lead. Cette option est désactivée par défaut.

<span id="duplicate-leads-and-merging"></span>
## Leads en doublon et fusion

Des leads ouverts peuvent être des doublons s’ils partagent une adresse e-mail, un numéro de téléphone ou un profil LinkedIn, ou s’ils portent le même nom avec des noms d’entreprise similaires. Une carte **Possible duplicate leads** s’affiche alors en haut de la fiche, expliquant pourquoi et proposant **Merge**.

Lors de la fusion, vous choisissez quel lead conserver et quelle valeur garder pour chaque champ différent ; l’IA suggère un choix et en explique la raison. Les tâches, commentaires et pièces jointes de l’autre lead sont déplacés vers le lead conservé, puis l’autre lead est supprimé et ses anciennes valeurs sont consignées dans la chronologie du lead conservé. La fusion requiert la permission de modification sur les deux leads.

Lorsque vous créez un lead en l’organisant avec l’IA et qu’un lead existe déjà pour la même personne, vous pouvez fusionner le contenu dans cette fiche au lieu d’en créer une nouvelle.

<span id="convert-a-lead"></span>
## Convertir un lead

Un lead doit avoir un responsable pour être converti : récupérez donc d’abord le lead s’il est dans le vivier. Lorsque vous êtes certain qu’il existe une réelle opportunité, choisissez **Convert** sur la fiche du lead. L’entreprise, le contact et l’opportunité peuvent chacun être créés ou liés à une fiche existante : NocoCRM recherche une entreprise par nom ou domaine web, et un contact par e-mail, téléphone ou nom identique, puis lie automatiquement la correspondance lorsqu’elle est unique. Lier une fiche existante ne remplit que ses champs vides, sauf si vous cochez les champs à écraser.

![La boîte de dialogue de conversion de lead, avec ses sections entreprise et contact](https://static-docs.nocobase.com/v3/apps/crm/lead-convert.webp)

Une nouvelle entreprise démarre au statut **Qualified**, et une nouvelle opportunité à l’étape **Qualification**. Un lead converti passe en lecture seule, et ses tâches sont transférées vers l’entreprise et l’opportunité.
