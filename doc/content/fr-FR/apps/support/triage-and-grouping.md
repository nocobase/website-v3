---
title: "Tri et tickets similaires"
description: "Le tri des tickets de NocoSupport ajoute des étiquettes et définit la priorité des nouveaux tickets ; la recherche du même problème regroupe les tickets qui signalent un problème identique afin que votre équipe puisse confirmer ou corriger."
---

Lorsqu’un nouveau ticket arrive, l’Agent effectue trois opérations à la suite : **Ticket triage**, **Find the same problem** et l’[investigation du ticket](investigation.md). Les deux premières attribuent d’emblée au ticket ses étiquettes, sa priorité et ses tickets similaires dès sa réception, afin que les membres du support n’aient pas à tout classer de zéro à l’ouverture.

<span id="ticket-triage"></span>
## Tri des tickets

Le tri lit le titre et le contenu du ticket, sélectionne les étiquettes appropriées parmi celles déjà définies dans **System settings › Tags**, et fixe la priorité. Cette priorité applique automatiquement les objectifs SLA correspondants.

- Les résultats du tri s’appliquent directement. La chronologie reçoit une entrée commençant par « Ticket triage » qui en explique la raison.
- Le tri n’écrase pas les étiquettes et priorités modifiées manuellement par un membre du support, et une valeur corrigée par un humain n’est plus proposée à nouveau sur ce ticket.
- Sur un ticket où le client a indiqué un niveau d’impact, le tri peut uniquement rehausser la priorité, jamais l’abaisser.
- Lorsque le client écrit à nouveau, le tri réexamine les éléments qui n’ont pas encore été confirmés, en tenant compte du nouveau message.

Le tri utilise exclusivement les étiquettes existantes et n’en crée jamais de nouvelles. Pour améliorer la pertinence du tri, définissez des étiquettes claires et décrivez vos produits et éditions dans le champ de contexte sur la [page Agent](agents.md#basics).

<span id="find-the-same-problem"></span>
## Trouver les tickets liés au même problème

Après le tri, l’Agent parcourt les tickets des 30 derniers jours pour repérer ceux qui signalent le même problème :

- Les **correspondances certaines** sont regroupées directement. Chaque ticket d’un groupe apparaît sous **Similar tickets** dans le volet droit des autres tickets, sous la mention **The tickets that report it**.
- Les **correspondances incertaines** sont listées sous **Possibly related**, afin qu’un membre de l’équipe les confirme.

Chaque groupe dispose d’une description des symptômes communs aux tickets qu’il rassemble ; lorsque la composition du groupe change, cette description est réécrite automatiquement.

Dans la section des tickets similaires d’un ticket, les membres du support peuvent :

- marquer un ticket comme **Not the same problem**, ou retirer le ticket actuel du groupe ;
- pour les tickets potentiellement liés, confirmer **Same problem** ou **Not the same problem** ;
- cliquer sur **Look again** pour relancer la recherche.

Les décisions prises par l’équipe sont mémorisées : un ticket marqué comme ne relevant pas du même problème ne sera plus replacé dans ce groupe.

Les groupes sont visibles par toutes les personnes autorisées à voir leurs tickets ; chacun ne voit que les tickets auxquels il a accès. Les principaux problèmes affichés dans [Insights](insights.md#top-issues) s’appuient également sur ces groupes.

![La section Similar tickets dans le volet droit d’un ticket, listant un ticket potentiellement lié et le motif associé](https://static-docs.nocobase.com/v3/apps/support/similar.webp)

## Taux d’acceptation

Sur la page Agent, les cartes du tri des tickets et de la recherche du même problème affichent leur taux d’acceptation : combien de modifications le tri a effectuées et combien ont été modifiées ensuite ; combien de fois des tickets ont été regroupés et combien ont été marqués comme ne relevant pas du même problème. Si ces chiffres sont faibles, vérifiez vos étiquettes et votre contexte, ou testez le comportement de l’Agent sur des cas réels dans [Evaluations](evaluations.md).
