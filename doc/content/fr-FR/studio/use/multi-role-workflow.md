---
title: Collaboration multi-rôles
metaDescription: Séparez les rôles de demandeur (Requester) et de responsable de développement (Development Owner) dans les éditions Professional et Enterprise afin de dissocier la confirmation des exigences, la réception métier et la fusion du code.
---

De nombreuses équipes répartissent les responsabilités afin que les référents métier formulent les demandes et valident les résultats, tandis que les ingénieurs lancent le développement et fusionnent le code. Dans les éditions Professional et Enterprise de Studio, vous pouvez attribuer séparément un **Requester** (demandeur) et un **Development Owner** (responsable de développement) sur chaque tâche afin que la confirmation, les questions métier, la réception et la fusion reviennent chacune à la bonne personne.

::figure multi-role-workflow | Le demandeur confirme les exigences et réceptionne la livraison, tandis que le responsable de développement lance l'exécution et effectue la fusion.

<span id="requester"></span>

## Responsabilités des rôles

En édition Community, un responsable unique prend en charge la prise en main, le démarrage du développement, la réception et la fusion. Les éditions Professional et Enterprise ajoutent les étapes **Confirm requirements** et **Accept delivery** de part et d'autre du canevas de workflow, séparant ainsi la validation métier de la livraison de code :

![Canevas de workflow en édition Enterprise avec étapes distinctes de confirmation des exigences, démarrage, réception de livraison et fusion](https://static-docs.nocobase.com/studio-guide-en-roles-20261127-9cb2501adb88.webp)

Prenons l'exemple d'une demande achats — bloquer les nouvelles commandes pour les fournisseurs suspendus tout en conservant la réception de marchandises sur les commandes existantes — où le responsable achats est **Requester** et un ingénieur est **Development Owner** :

- **Requester** (par défaut le créateur de la tâche) : relit la description et les critères d'acceptation, répond aux questions métier pendant le développement, puis valide ou renvoie le résultat métier après livraison.
- **Development Owner** : prend la tâche en charge, lance l'exécution par les agents une fois les exigences confirmées, puis vérifie les contrôles de PR et la revue de code avant de fusionner après la réception métier. Si aucun Development Owner n'est sélectionné à la création, Studio applique le [responsable par défaut](../project/workflows.md) du projet.

Lorsqu'une même personne cumule les deux rôles, elle peut démarrer le développement et fusionner directement sans étape de passage de relais supplémentaire.

Lorsque deux personnes se partagent les rôles, Studio applique des frontières de permissions strictes :

- Le Requester ne peut ni réaffecter le Development Owner ni modifier le workflow de développement de la tâche.
- Le Development Owner ne peut ni réaffecter le Requester ni contourner la réception métier pour fusionner ou clôturer la tâche.
- Un chef de projet ou un membre disposant des droits de gestion du projet peut réaffecter l'un ou l'autre rôle si nécessaire.

## Confirmer les exigences et démarrer le développement

Les deux rôles partagent la même barre d'étapes en direct en haut de la tâche, qui indique qui doit prendre la tâche en main ou la démarrer, quand les agents sont actifs et qui intervient ensuite pour la réception et la fusion :

1. **Le Development Owner prend la tâche en charge** : ouvrez la tâche assignée dans **My Tasks** et cliquez sur **Take over** pour accepter la responsabilité.
2. **Le Requester confirme les exigences** : ouvrez la tâche depuis **Requester decisions** dans la [boîte de réception](my-tasks.md#inbox), vérifiez la description et les critères d'acceptation, puis cliquez sur **Confirm requirements**. Toute modification de la description de la tâche tant qu'elle est en **Backlog** impose une nouvelle confirmation.

   ![Le demandeur vérifie les critères d'acceptation et clique sur Confirm requirements](https://static-docs.nocobase.com/studio-guide-en-confirm-20261127-348234208ba1.webp)

3. **Le Development Owner démarre le développement** : une fois les exigences marquées comme confirmées, cliquez sur **Start** afin que l'Agent coordinateur lance l'exécution selon le [workflow](../project/workflows.md) du projet.

   ![Une fois les exigences confirmées, le responsable de développement peut démarrer l'exécution](https://static-docs.nocobase.com/studio-guide-en-start-20261127-05c759dfe470.webp)

## Répondre aux questions et réceptionner la livraison

**Répondre aux questions métier en cours de développement** : si un agent rencontre une question de règle métier en cours d'exécution (par exemple, savoir si la réception de marchandises reste autorisée sur des commandes passées avant la suspension), la tâche reste en **In Progress**. Le Requester peut répondre directement depuis **Requester decisions**, publiant sa décision dans les commentaires de la tâche pour permettre à l'agent de poursuivre. Un Development Owner connaissant la règle peut également répondre au nom du Requester directement dans la tâche.

**Réception métier ou renvoi** : dès que la tâche passe à **In Review**, le Requester ouvre le rapport de livraison et l'aperçu de PR en direct depuis **Requester decisions** et vérifie les deux scénarios avec le même fournisseur suspendu : les nouvelles commandes sont bloquées, tandis que les commandes passées avant la suspension permettent toujours de réceptionner les marchandises. Cliquez sur **Accept** si tout est conforme ; cliquez sur **Send back** en précisant l'étape en échec (avec des captures d'écran si utile) pour renvoyer la tâche en **In Progress** afin d'appliquer les correctifs.

![Le demandeur choisit Accept ou Send back pendant que le responsable de développement attend pour fusionner](https://static-docs.nocobase.com/studio-guide-en-accept-20261127-a2c5dc91ed1b.webp)

**Fusionner et clôturer** : tant que le Requester n'a pas cliqué sur **Accept**, la barre d'étapes indique que la tâche attend la réception métier et les actions de fusion/clôture restent désactivées pour le Development Owner. Après réception, le Development Owner vérifie les contrôles et la revue de code, puis finalise [Valider et fusionner](accept.md).

Si une nouvelle PR est rattachée après la réception métier, le Requester doit valider de nouveau. Lorsque le Development Owner renvoie une tâche pour des modifications ayant un impact sur le comportement métier, cochez **Require the requester to accept again**.

## Disponibilité selon les éditions

| Édition | Modèle de rôles |
| --- | --- |
| Community | Un responsable de tâche unique gère le démarrage, les questions, la réception et la fusion |
| Professional / Enterprise | Prend en charge des rôles distincts de Requester et de Development Owner avec passages de relais contrôlés par étapes |

Pour configurer les workflows par défaut, les responsables de développement par défaut et les workflows personnalisés, consultez [Workflows](../project/workflows.md).
