---
title: Valider et fusionner
metaDescription: Vérifiez le rapport de livraison, les contrôles de PR et la revue indépendante, testez dans l'aperçu en direct sous de vrais rôles métier, puis fusionnez ou renvoyez pour correction.
---

Une fois que les agents ont terminé le développement, les auto-tests et la revue indépendante, Studio génère un rapport de livraison structuré et soumet la tâche à réception. Passez en revue le rapport de livraison et les contrôles automatisés au regard de vos critères d'acceptation — et **ouvrez toujours l'aperçu en direct pour tester vous-même les parcours métier réels et les permissions** avant de fusionner.

Lorsque les exigences et le développement sont répartis entre deux rôles, le demandeur valide d'abord le résultat métier, puis le responsable de développement fusionne la PR ou clôture la tâche. Consultez [Collaboration multi-rôles](multi-role-workflow.md#requester).

## Examiner le rapport de livraison

Ouvrez la tâche depuis **My Tasks › Waiting for you** ou depuis **Requester decisions** dans la [boîte de réception](my-tasks.md#inbox). Consultez la carte **Needs you** en haut de page, puis parcourez le rapport de livraison :

![Les actions de réception figurent en haut de la tâche, au-dessus du rapport de livraison structuré](https://static-docs.nocobase.com/studio-en-req-accept-20261111-normal-2x.webp)

| Section | Points à vérifier |
| --- | --- |
| Before and agreed approach | Correspond à la demande initiale et à chaque règle métier arrêtée pendant les échanges |
| Changes | Périmètre exact couvert par cette livraison |
| Verification | Enregistrements de tests, environnements vérifiés et constats de la revue indépendante |
| Remaining issues | Éléments non achevés et impact associé |
| Acceptance criteria | Résultats vérifiables étayés par des éléments de preuve |

Cliquez sur les captures d'écran jointes pour les agrandir. S'il manque une preuve de vérification critique, demandez à l'agent de la fournir avant de prendre votre décision.

## Tester dans l'aperçu en direct

> [!IMPORTANT] Testez toujours dans l'aperçu en direct — ne fusionnez jamais uniquement parce que les contrôles sont au vert
> Les contrôles automatisés et les revues inter-modèles détectent les erreurs de build, les régressions et les défauts de code évidents, mais ils ne remplacent pas une vérification produit réelle. Ouvrez toujours l'aperçu en direct et déroulez vos scénarios d'acceptation pour contrôler la mise en page, les permissions sous de vrais rôles et les cas limites avant de fusionner.

Il existe **deux moyens rapides d'ouvrir l'aperçu en direct** (mis en évidence ci-dessous) :

1. **À droite de la ligne PR sous le titre de la tâche** : cliquez sur **Preview** pour lancer directement l'application d'aperçu en direct, et cliquez sur **Account** juste à côté pour afficher et copier les identifiants administrateur initiaux de l'aperçu.
2. **Onglet Code & previews** : cliquez sur **Open preview** sur la carte de la PR liée, et vérifiez en bas de la carte que le statut de l'aperçu indique **Accessible** et reflète bien le dernier commit.

![Ouvrir l'aperçu en direct et copier les identifiants depuis la ligne PR ou l'onglet Code & previews](https://static-docs.nocobase.com/studio-en-preview-20261218-4281944573.webp)

Une fois dans l'application d'aperçu, vérifiez trois points :

- **Confirmer le dernier commit** : si de nouveaux commits ont été poussés après la construction de l'aperçu, attendez la mise à jour de l'aperçu avant de tester afin de ne pas évaluer du code obsolète.
- **Vérifier le prototype et les scénarios d'acceptation** : comparez l'interface exécutée avec votre prototype HTML validé et vos critères d'acceptation, en testant les parcours principaux — création, modification, filtrage, approbation — ainsi que les cas limites.
- **Basculer sur de vrais rôles métier pour contrôler les permissions** : ne vous contentez pas de naviguer en tant qu'administrateur système avant de fusionner. Connectez-vous avec des rôles standards et restreints pour vérifier la visibilité des menus, la portée des données par ligne et le blocage des actions non autorisées.

Pour la configuration des builds d'aperçu, la relance de déploiements et les règles d'exclusion, consultez [Aperçus de PR](../configure/pr-previews.md#pr-previews).

## Contrôles de PR et revue indépendante

Cliquez sur **View changes** pour ouvrir directement la PR sur votre plateforme Git, ou utilisez l'onglet **Code & previews** pour consulter ensemble les PR liées, l'état des contrôles et les liens vers les journaux :

![Résultats des contrôles de PR, détails d'aperçu et bouton de fusion directement dans la tâche](https://static-docs.nocobase.com/studio-en-req-preview-20261111-normal-2x.webp)

- **Contrôles de PR** : les sources de contrôles se configurent par dépôt et prennent en charge la CI de la plateforme Git, une CI externe ou les auto-contrôles d'agent (voir [Contrôles du dépôt](../configure/checks.md)). Tout contrôle qui n'est pas marqué **Reference** est requis ; l'échec d'un contrôle de référence ne bloque pas la fusion dans Studio.
- **Revue de code indépendante** : dans le workflow standard, l'Agent coordinateur privilégie un agent disponible et compétent reposant sur un **autre fournisseur de modèles** pour la revue indépendante (en ne se rabattant sur le même fournisseur que si aucun modèle d'un fournisseur différent n'est disponible). Les critères de revue et la gravité des anomalies sont régis par les [Skills](../project/skills.md) de revue du projet. Les problèmes bloquants sont renvoyés à l'agent d'implémentation pour correction ; les sujets hors périmètre sont consignés avec leur impact et leurs preuves pour un suivi séparé.

Si une PR en attente de réception rencontre des conflits de fusion ou un échec sur des contrôles requis, cliquez sur **Resolve conflicts**, **Fix failed checks** ou **Resolve conflicts and fix checks** dans la carte **Needs you**. La tâche repasse à **In Progress** pour qu'un agent traite le problème automatiquement :

![Renvoyer des contrôles de PR en échec à un agent directement depuis la carte Needs you](https://static-docs.nocobase.com/studio-en-fix-20261218-fe655663f1.webp)

## Fusionner la PR

Une fois vos tests sur l'aperçu en direct concluants, la PR sortie de l'état brouillon, sans conflit de fusion et avec tous les contrôles requis au vert :

1. Cliquez sur **Merge**, vérifiez la branche cible, la méthode de fusion et le titre du commit, puis confirmez.
2. Si de nouveaux commits arrivent sur la PR pendant que vous confirmez, Studio vous demande de reconfirmer afin qu'aucun code non vérifié ne soit fusionné par erreur.
3. Dès que toutes les PR liées sont fusionnées, la tâche passe automatiquement à **Done**.

Pour les tâches sans PR (comme une étude ou de la documentation), cliquez sur **Accept** pour clôturer la tâche.

**Responsabilités et garde-fous de fusion** :

- Ni l'Agent coordinateur ni les Agents d'exécution ne peuvent valider une tâche ou fusionner du code à la place d'un humain.
- Les fusions utilisent d'abord votre compte Git personnel connecté, puis se rabattent sur la connexion Git de l'espace de travail si aucun compte personnel n'est connecté. Les droits et règles de protection de branches de votre plateforme Git s'appliquent toujours.
- Lorsque des contrôles requis échouent ou n'ont pas remonté de résultat, les membres disposant du droit de dérogation peuvent choisir **Merge anyway** en précisant un motif ; Studio journalise cette action sur la PR et dans l'activité de la tâche (les agents ne peuvent pas outrepasser les contrôles).

Si vous fusionnez une PR directement sur votre plateforme Git, Studio synchronise automatiquement le statut via webhooks ou polling. N'utilisez **Mark as merged** que lorsqu'un enregistrement manuel est nécessaire. Pour suivre la livraison après la fusion, consultez [Versions](../release/overview.md).

## Renvoyer pour modification

Si vous relevez le moindre écart lors des tests sur l'aperçu ou de la relecture du rapport, ne forcez pas la fusion. Cliquez sur **Send back**, indiquez clairement **le compte utilisé, les étapes suivies, ce que vous avez réellement observé et ce que vous attendiez**, puis envoyez. La tâche repasse à **In Progress** afin que l'Agent coordinateur confie les correctifs et soumette à nouveau la livraison :

```prompt
Connecté à l'aperçu en tant qu'acheteur, j'ai encore pu créer une nouvelle commande pour un fournisseur suspendu. Bloque les nouvelles commandes pour les fournisseurs suspendus tout en laissant les commandes existantes consultables et la réception de marchandises autorisée.
```

<span id="reopen"></span>

## Rouvrir une tâche

Les tâches pilotées par l'Agent coordinateur peuvent toujours être poursuivies après être passées à **Done** ou **Canceled**. Lorsque le responsable de la tâche mentionne `@` Agent coordinateur dans un commentaire en décrivant le travail complémentaire attendu, la tâche repasse automatiquement à **In Progress**. Si un transfert de responsabilité est en attente, finalisez d'abord ce transfert.
