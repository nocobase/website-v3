---
title: Guide des bonnes pratiques
metaDescription: Séparez clairement My Sessions et My Tasks, anticipez les délais de livraison, combinez agents locaux et acceptation Studio, traitez les petites tâches en lot et réutilisez nos modèles de tâches.
---

<p class="sbp-lead">Une collaboration efficace dans Studio repose sur une frontière nette : <strong>My Sessions sert à discuter des besoins, arrêter les plans et assister l'acceptation ; My Tasks est strictement dédié à l'exécution.</strong> Traitez chaque tâche comme un sous-agent purement exécutant, et le développement quotidien se réduit à une boucle rapide en trois étapes.</p>

## Deux espaces clés aux rôles bien séparés

Savoir quand échanger dans [My Sessions](../join/runner-agent.md) et quand déléguer dans [My Tasks](../use/my-tasks.md) est la base d'une bonne utilisation de Studio.

<div class="sbp-grid-2">
  <div class="sbp-card sbp-card-session">
    <div class="sbp-card-head">
      <div class="sbp-card-title">My Sessions</div>
      <span class="sbp-badge sbp-badge-primary">Chat principal · Réfléchir &amp; décider</span>
    </div>
    <p class="sbp-card-sub">Pour les <strong>besoins, l'analyse de problèmes, la conception et l'aide à la revue</strong>.</p>
    <ul class="sbp-list">
      <li>Clarifier les demandes floues, le contexte métier, le périmètre et les hors-périmètre</li>
      <li>Rechercher les causes racines et comparer les options techniques ou UX</li>
      <li>Arrêter le plan d'exécution, le prototype léger et les critères d'acceptation</li>
      <li>Découper et créer les tâches, puis aider à vérifier les anomalies lors de l'acceptation</li>
    </ul>
    <div class="sbp-card-foot"><strong>Style :</strong> Explorer librement, poser des questions de suivi et lever ici chaque incertitude.</div>
  </div>
  <div class="sbp-card sbp-card-task">
    <div class="sbp-card-head">
      <div class="sbp-card-title">My Tasks</div>
      <span class="sbp-badge sbp-badge-info">Sous-agent · Exécution pure</span>
    </div>
    <p class="sbp-card-sub">Pour <strong>recevoir un plan clair et livrer de bout en bout</strong>.</p>
    <ul class="sbp-list">
      <li>L'Agent coordinateur orchestre les étapes et répartit le travail aux agents d'exécution</li>
      <li>Exécute les contrôles, construit le projet et déploie l'aperçu de PR</li>
      <li>Vérifie d'abord lui-même le résultat selon les critères d'acceptation de la tâche</li>
      <li>Publie le rapport de livraison et le lien d'aperçu, puis passe à <strong>In Review</strong></li>
    </ul>
    <div class="sbp-card-foot"><strong>Style :</strong> Donner des directives concrètes et sans ambiguïté — <strong>éviter les questions ouvertes</strong>.</div>
  </div>
</div>

<div class="sbp-callout" role="note">
  <div class="sbp-callout-title">Règle d'or : traitez chaque tâche comme un sous-agent d'exécution — ne discutez jamais des besoins dans une tâche</div>
  <p>Les tâches s'exécutent de manière asynchrone à travers plusieurs étapes orchestrées. Discuter des besoins, débattre de détails mineurs ou poser des questions ouvertes dans une tâche entraîne de <strong>longs délais à chaque aller-retour</strong> et provoque souvent des modifications prématurées qui <strong>manquent leur cible et imposent des reprises</strong>.</p>
  <p><strong>À la place :</strong> ramenez toute discussion, investigation ou arbitrage dans <strong>My Sessions</strong> ; ne revenez dans la tâche qu'avec une directive précise.</p>
</div>

## Modèle de collaboration : une session principale qui distribue plusieurs tâches d'exécution

::figure studio-best-practices-style+studio-sessions-and-tasks | My Sessions transforme les besoins en plans arrêtés et les distribue ; les tâches 1, 2 et 3 s'exécutent indépendamment.

## Flux de développement simplifié en trois étapes

Le développement quotidien suit trois étapes claires (voir [Aperçus de PR](../configure/pr-previews.md) et [Accepter et fusionner](../use/accept.md)) :

<div class="sbp-steps">
  <div class="sbp-step">
    <div class="sbp-step-num">01</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Conception de la solution</div>
        <span class="sbp-badge sbp-badge-primary">My Sessions</span>
      </div>
      <p>Discutez des besoins, des limites et du plan d'implémentation avec un agent dans <strong>My Sessions</strong>, en joignant un prototype léger conforme aux conventions frontend de votre projet lorsqu'il y a des changements d'interface. <strong>Vérifiez que le plan est complet et sans aucun point en suspens</strong> avant de rédiger la fiche autonome, les critères d'acceptation et de démarrer les tâches.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">02</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Exécution par l'agent</div>
        <span class="sbp-badge sbp-badge-info">My Tasks</span>
      </div>
      <p>Démarrez la tâche afin que l'Agent coordinateur orchestre le code, les contrôles et l'aperçu de manière autonome. Évitez le bavardage pendant l'exécution — si la tâche passe à <strong>Blocked</strong> et nécessite une décision, évaluez d'abord les options dans <strong>My Sessions</strong>, puis répondez dans la tâche avec une directive précise.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">03</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Auto-contrôle et validation humaine</div>
        <span class="sbp-badge sbp-badge-success">My Tasks &amp; My Sessions</span>
      </div>
      <p>L'acceptation passe par deux filtres — d'abord l'auto-contrôle de l'agent dans la tâche, puis la validation humaine dans l'aperçu :</p>
      <div class="sbp-substeps">
        <div class="sbp-substep">
          <div class="sbp-substep-label">Filtre 1 · Auto-contrôle dans la tâche</div>
          <p>Avant de passer à <strong>In Review</strong>, les agents vérifient chaque point des <strong>critères d'acceptation</strong>, valident les contrôles et joignent le rapport de livraison ainsi que le lien d'aperçu.</p>
        </div>
        <div class="sbp-substep">
          <div class="sbp-substep-label">Filtre 2 · Validation humaine en aperçu (assistée par agent)</div>
          <p>Vérifiez que l'aperçu correspond au dernier commit, puis testez les parcours clés et permissions avec de <strong>vrais rôles métier</strong> (en vous appuyant sur <strong>My Sessions</strong> pour diagnostiquer les cas limites). En cas de renvoi pour correction, indiquez <strong>le compte utilisé, les étapes suivies, le résultat observé et le résultat attendu</strong>, puis fusionnez une fois confirmé.</p>
        </div>
      </div>
    </div>
  </div>
</div>

## Quatre règles essentielles pour concevoir la solution

<p class="sbp-desc">La qualité d'exécution dépend fortement de la fiche préparée à l'étape 1. Vérifiez ces quatre règles avant de démarrer une tâche :</p>

<div class="sbp-grid-2">
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Règle 01</span>
      <div class="sbp-rule-title">Fiche autonome et zéro TBD : préciser permissions et cas limites</div>
    </div>
    <p>Chaque tâche s'exécute de manière isolée et ne retient pas les accords implicites d'une session. Tranchez tout point ouvert (zéro TBD) avant le lancement en détaillant <strong>les permissions, l'impact sur les données existantes, le hors-périmètre et des critères d'acceptation vérifiables</strong>.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">À faire</span>Inclure objectifs, périmètre, règles de permissions et données existantes ainsi que critères testables directement dans la fiche.</div>
      <div><span class="sbp-no">À éviter</span>N'écrire qu'un titre ou le cas nominal en laissant la tâche deviner les cas limites.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Règle 02</span>
      <div class="sbp-rule-title">Lire le code existant d'abord et réutiliser les capacités en place</div>
    </div>
    <p>Sélectionnez le projet cible dans <strong>My Sessions</strong> et faites inspecter les tables, composants et capacités intégrées (permissions, approbations, stockage de fichiers) avant d'arrêter le plan — pour concevoir selon l'architecture réelle sans réinventer l'existant.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">À faire</span>Demander à l'agent de session d'analyser le code actuel et de repérer les modules réutilisables avant de figer le plan.</div>
      <div><span class="sbp-no">À éviter</span>Concevoir sans sélectionner le projet ou deviner API et tables de mémoire.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Règle 03</span>
      <div class="sbp-rule-title">Synthétiser en session : éviter gros documents, ZIP et liens restreints</div>
    </div>
    <p>Les runtimes isolés ne disposent pas de votre session personnelle pour lire des liens protégés, et les documents externes évoluent ; déposer des PRD de dizaines de pages ou des archives <code>.zip</code> noie aussi les règles clés et favorise les contresens.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">À faire</span>Digérer d'abord documents, maquettes et archives dans <strong>My Sessions</strong>, puis coller des conclusions concises et validées dans la tâche.</div>
      <div><span class="sbp-no">À éviter</span>Joindre de lourds PRD ou fichiers <code>.zip</code>, ou coller des URL de wiki/Figma comme unique spécification.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Règle 04</span>
      <div class="sbp-rule-title">Prototyper d'abord les changements d'UI selon les conventions du projet</div>
    </div>
    <p>Mises en page et interactions complexes se décrivent mal par texte seul — créez d'abord un prototype HTML léger sur une page dans <strong>My Sessions</strong> pour aligner l'interface sur le système existant du projet. Pour les applications NocoBase, cela implique généralement :</p>
    <div class="sbp-pills" aria-label="Exemples de conventions frontend">
      <span class="sbp-pill">Composants shadcn/ui</span>
      <span class="sbp-pill">Tokens de thème sémantiques</span>
      <span class="sbp-pill">Mises en page existantes</span>
      <span class="sbp-pill">Formulaires et tableaux standards</span>
      <span class="sbp-pill">Usage cohérent Dialog / Sheet</span>
    </div>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">À faire</span>Valider l'agencement via un prototype léger réutilisant composants et tokens existants pour limiter les reprises.</div>
      <div><span class="sbp-no">À éviter</span>Spécifier une interface complexe uniquement par texte ou inventer un style en conflit avec l'application.</div>
    </div>
  </div>
</div>

## Scénarios pratiques et délais d'exécution

<p class="sbp-desc">Comprendre pourquoi une tâche Studio prend plus de temps — et combiner les agents de code locaux avec <strong>My Sessions</strong> selon la phase du projet — réduit l'attente et les reprises.</p>

### Pourquoi une tâche Studio prend plus de temps

Un agent de code local s'arrête dès qu'il a produit du code pour une personne. Une tâche standard dans Studio automatise en arrière-plan toute la chaîne de livraison d'équipe (voir [Workflows](../project/workflows.md)) :

- **Chaîne de livraison automatisée** : préparation d'une branche isolée et chargement des Skills et de la mémoire projet, conception préalable si nécessaire, implémentation avec correction automatique des contrôles échoués, **revue croisée indépendante par un modèle d'un autre fournisseur**, déploiement d'un aperçu de PR en direct, puis auto-contrôle selon les critères d'acceptation et rapport de livraison.
- **Ce que vous y gagnez** : un délai asynchrone plus long par tâche offre une exécution parallèle sans surveillance constante et une fiabilité de niveau équipe, permettant aux humains de se concentrer sur la conception et la validation.
- **Accélérer les petits changements** : basculez les modifications à faible risque (libellés, textes) sur le workflow **Lightweight** dans les propriétés de la tâche, et activez **No preview required** lorsqu'aucun aperçu UI n'est utile (voir [Aperçus de PR](../configure/pr-previews.md)).

### Poser les bases avec un agent local, puis valider dans Studio

Chaque phase du projet demande un équilibre différent entre réactivité immédiate et gouvernance :

- **Construction initiale (0 à 1) et exploration intensive** : le socle technique, les mises en page principales et les prototypes rapides profitent de l'itération instantanée avec un agent de code local. Une fois la base fonctionnelle, poussez-la sur le dépôt et ouvrez une PR pour laisser Studio gérer les contrôles automatisés, la revue indépendante et l'acceptation via l'aperçu de PR (voir [Modèle de tâche d'acceptation pour une PR existante](#modèle-de-tâche-dacceptation-pour-une-pr-existante)).
- **Itérations continues (1 à N) et travail d'équipe** : une fois la fondation stabilisée, menez les évolutions quotidiennes, corrections de bugs et tâches parallèles dans la boucle Studio **My Sessions → My Tasks → Acceptation en aperçu**. Vous pouvez aussi connecter votre agent local via `nb-studio` pour consulter et créer des tâches (voir [Utiliser un agent de code local](../join/local-agent.md)).

### Découper les grands besoins en boucles métier vérifiables séparément

Évitez d'empiler tout un module dans une seule tâche géante (PR trop volumineuses, allers-retours de revue, aperçu difficile à vérifier) autant que de découper mécaniquement par couche technique (« tâche 1 backend, tâche 2 frontend », qui empêche de valider la tâche 1 en aperçu et met la tâche 2 en attente).

- **Découper par tranches verticales vérifiables** : chaque tâche doit idéalement livrer une petite boucle complète, démontrable et validable de façon autonome dans l'aperçu en direct.
- **Enchaîner l'ordre par prérequis et paralléliser ce qui ne se chevauche pas** : définissez des **dépendances préalables** dans les propriétés de la tâche lorsque l'ordre importe (voir [Soumettre une demande](../use/raise-a-request.md)), et ne lancez en parallèle que les tâches qui modifient des fichiers distincts.

### Confier le traitement par lot des petites tâches à un agent

Après une passe de recette, de nombreuses petites retouches s'accumulent souvent (textes, alignements, filtres). Plutôt que de saisir et suivre chaque fiche manuellement, confiez toute la liste à un agent dans **My Sessions** (ou à un agent local connecté via `nb-studio`) :

- **Regrouper dans une seule tâche les retouches d'une même page ou d'un même module** : évite d'ouvrir plusieurs PR concurrentes sur les mêmes fichiers, source de conflits de fusion répétés et de temps de revue/aperçu multipliés.
- **Découper en lot les éléments indépendants pour les exécuter en parallèle** : laissez l'agent rédiger les descriptions et critères d'acceptation puis créer les tâches en une fois, en associant le workflow **Lightweight** aux retouches mineures ; demandez ensuite à l'agent dans **My Sessions** de synthétiser l'avancement et les tâches prêtes pour validation depuis la liste liée.

### En cas de tâche bloquée, demander une solution à l'agent dans My Sessions

Lorsqu'une tâche passe à **Blocked** avec une carte **Needs you** et que vous hésitez sur l'impact métier, les arbitrages techniques ou la cause d'une erreur, évitez de renvoyer une question ouverte dans les commentaires de la tâche : chaque aller-retour relance l'orchestration complète et allonge l'attente.

- **Consulter avec le contexte complet** : cliquez sur **Ask Agent** en haut à droite de la page de tâche (préchargé avec le contexte de la tâche ; voir [Suivre l'avancement](../use/follow-progress.md)), ou saisissez `#<ID-tâche>` dans votre session dédiée pour y rattacher la tâche bloquée.
- **Trancher d'abord, donner la consigne ensuite** : demandez à l'agent de session de lire le code et les journaux d'exécution, d'expliquer le blocage et de comparer les options ; une fois votre choix arrêté, renvoyez une directive claire dans la tâche bloquée.

### Capitaliser les règles durables dans Skills, la base de connaissances et Project Memory

Répéter les mêmes normes de code et contraintes métier dans chaque fiche de tâche fait perdre du temps et expose aux oublis. Placez chaque règle durable au bon endroit pour qu'elle s'applique automatiquement aux tâches suivantes :

- **Normes de code, d'UI et de revue** : enregistrez-les dans [Skills](../project/skills.md) et montez-les comme compétences permanentes du projet afin de ne plus les rappeler dans chaque tâche.
- **Politiques métier et documents de référence** : maintenez-les dans la [base de connaissances](../project/knowledge-base.md), accessible à la fois à l'équipe et aux agents avec gestion des droits.
- **Contraintes précises arrêtées en développement ou en recette** : consignez-les dans [Project Memory](../project/project-memory.md) avec les PR pour conserver le contexte d'un membre ou d'un modèle à l'autre, et nettoyez périodiquement les entrées obsolètes.

## Communiquer dans les tâches : directives vs questions ouvertes

<p class="sbp-desc">Avant de répondre dans une tâche, demandez-vous : « Ce message contient-il une question ouverte ou un choix non tranché ? » Si oui, passez d'abord par <strong>My Sessions</strong>.</p>

<div class="sbp-table-wrap">
  <table class="sbp-table">
    <thead>
      <tr>
        <th style="width:18%">Situation</th>
        <th style="width:40%">À éviter (questionner / discuter dans la tâche)</th>
        <th style="width:42%">À privilégier (décider en session, envoyer une directive)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Interaction UI</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>« Vaut-il mieux un dialogue ou un tiroir latéral pour ce formulaire de création ? Qu'est-ce qui te semble le plus fluide ? »</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>« Passer le formulaire de création d'un Dialog à un Sheet de largeur moyenne à droite en conservant les champs ; fermer et rafraîchir la liste après soumission réussie. »</td>
      </tr>
      <tr>
        <td>Anomalie en aperçu</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>« Le bouton Enregistrer ne fait rien dans l'aperçu — est-ce l'API qui échoue ou le frontend qui ne l'appelle pas ? Peux-tu regarder ? »</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>Diagnostiquer d'abord dans <strong>My Sessions</strong>, puis indiquer : « Corriger le bouton Enregistrer : afficher les erreurs de validation sous les champs invalides et envoyer la requête API uniquement lorsque le formulaire est valide. »</td>
      </tr>
      <tr>
        <td>Changement de périmètre</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>« Peux-tu aussi voir s'il est possible d'ajouter un export par lot ? Si c'est trop lourd, laisse tomber. »</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>Décider dans <strong>My Sessions</strong> s'il faut l'inclure ou créer une tâche dédiée ; s'il est inclus, préciser : « Ajouter un bouton d'export CSV dans la barre d'outils de la liste, exportant uniquement les lignes filtrées avec la même permission que la consultation de la liste. »</td>
      </tr>
      <tr>
        <td>Décision sur blocage</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>« C'est bloqué — entre l'option A et l'option B, laquelle impacte le moins les API existantes ? Je ne suis pas sûr. »</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>Comparer d'abord les options dans <strong>My Sessions</strong>, puis répondre avec la décision : « Retenir l'option A : conserver les champs API existants pour la rétrocompatibilité, rendre le nouveau champ facultatif et ajouter des tests unitaires. »</td>
      </tr>
    </tbody>
  </table>
</div>

## Modèle réutilisable de description de tâche

### Modèle de tâche de développement standard

Une fois la conception finalisée sans point ouvert dans **My Sessions**, utilisez ce modèle pour garder un contexte complet et fournir des critères clairs à l'auto-contrôle du filtre 1.

```markdown title="Modèle de tâche de développement standard (Markdown)"
## Contexte et objectif
- Problème à résoudre et résultat attendu (une phrase sur la valeur principale)

## Plan d'implémentation (arrêté, sans point en suspens)
- Pages / modules / API / tables concernés : lister explicitement (les responsables métier peuvent demander à l'agent de session de compléter les chemins techniques à partir du code)
- Règles métier clés et logique d'interaction (entièrement arrêtées, zéro TBD) :
  1. Règle 1 (champs clés, transitions d'état, permissions)
  2. Règle 2 (messages de validation, états vides, cas limites)

## Hors périmètre (Out of Scope)
- Lister explicitement ce qui ne doit pas changer pour éviter toute dérive

## Prototype léger (optionnel, en cas de changement d'interface)
- Joindre un prototype concis sur une seule page respectant les conventions frontend du projet (pour une app NocoBase : shadcn/ui et tokens sémantiques)
- Ne pas joindre de spécifications volumineuses, d'archives ZIP ni de liens externes restreints

## Critères d'acceptation (auto-contrôle dans la tâche + validation en aperçu)
1. [Comportement] Comportement concret, vérifiable et résultat attendu
2. [UI / conventions] (En cas de changement d'interface) Conforme aux conventions frontend du projet sur tous les thèmes et écrans étroits
3. [Cas limites / permissions] Les saisies invalides et accès non autorisés se comportent comme spécifié
4. [Livraison] Tous les contrôles requis passent et l'environnement d'aperçu permet de vérifier tous les points ci-dessus
```

### Modèle de tâche d'acceptation pour une PR existante

Lorsque l'implémentation de base a déjà été réalisée en local avec un agent de code puis poussée dans une PR, créez la tâche d'acceptation selon cette structure et liez cette PR à la tâche afin que les agents **exécutent les contrôles, la revue croisée indépendante, la vérification en aperçu et les corrections directement sur la branche existante sans créer de nouvelle PR** :

```markdown title="Modèle de tâche d'acceptation pour une PR existante (Markdown)"
## PR existante et contexte
- Dépôt et PR cibles : <dépôt> #<numéro-PR> (branche : <branche-source> -> <branche-cible>)
- Consigne d'exécution : l'implémentation de base est déjà poussée sur cette PR ; exécuter les contrôles, la revue croisée indépendante et les corrections directement sur cette branche — ne pas créer de nouvelle branche ni réimplémenter de zéro
- Objectif : résumer en une phrase le problème résolu et la valeur métier de cette PR

## Périmètre des changements et prérequis de test
- Pages / modules / API / tables concernés : lister les zones clés modifiées
- Prérequis et points d'entrée de test : variables d'environnement ou données de démonstration requises, page/menu de départ et comptes de rôles de test
- Déjà vérifié en local : ex. tests unitaires et parcours UI principaux
- Points à vérifier dans Studio : ex. permissions multi-rôles, cas limites et test sur l'aperçu de PR

## Exigences de revue et de correction
- Points d'attention de la revue croisée : conformité aux règles métier, risques d'élévation de privilèges, compatibilité des données et régressions, conventions de code et d'interface du projet
- Traitement des anomalies : en cas d'échec d'un contrôle requis ou de remarque bloquante en revue, corriger et pousser directement sur cette branche jusqu'à ce que tous les contrôles passent et que l'aperçu reflète le dernier commit
- Hors périmètre (Out of Scope) : lister explicitement ce qui ne doit pas être refactorisé dans cette PR

## Critères d'acceptation (auto-contrôle dans la tâche + validation en aperçu)
1. [Comportement] Parcours métier principaux et résultats attendus à vérifier point par point
2. [Permissions / cas limites] Vérifier les menus, la portée des données et le blocage des actions non autorisées avec de vrais rôles métier (pas uniquement administrateur)
3. [UI / conventions] (En cas de changement d'interface) Conforme aux conventions frontend du projet sur tous les thèmes et écrans étroits
4. [Livraison] Tous les contrôles requis passent, aucun point bloquant en revue indépendante, aperçu de PR accessible accompagné du rapport de livraison et des preuves de test
```
