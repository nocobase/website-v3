---
title: Guide des bonnes pratiques
metaDescription: Séparez clairement My Sessions et My Tasks, suivez le cycle en trois étapes conception, exécution et acceptation, et rédigez des fiches de tâches autonomes pour NocoBase Studio.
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

Plus de jalons lourds ni de passages de relais manuels — le développement quotidien tient en trois étapes claires (voir [Aperçus de PR](../configure/pr-previews.md) et [Accepter et fusionner](../use/accept.md)) :

<div class="sbp-steps">
  <div class="sbp-step">
    <div class="sbp-step-num">01</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Conception avec l'agent</div>
        <span class="sbp-badge sbp-badge-primary">My Sessions</span>
      </div>
      <p>Discutez des besoins, des limites et du plan d'implémentation avec un agent dans <strong>My Sessions</strong>, en joignant un prototype léger conforme aux conventions frontend NocoBase lorsqu'il y a des changements d'interface. <strong>Vérifiez que le plan d'implémentation est complet et sans aucun point en suspens</strong> avant de rédiger la fiche autonome, les critères d'acceptation et de démarrer les tâches.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">02</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Exécution par l'agent</div>
        <span class="sbp-badge sbp-badge-info">My Tasks</span>
      </div>
      <p>Démarrez la tâche afin que l'Agent coordinateur orchestre le code, les contrôles et l'aperçu de manière autonome. Évitez le bavardage pendant l'exécution — si la tâche passe à <strong>Blocked</strong> ou nécessite un ajustement en cours de route, répondez par une directive précise ; tranchez d'abord les questions complexes dans <strong>My Sessions</strong>.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">03</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Acceptation assistée par agent</div>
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
          <p>Testez les pages réelles et les parcours métier dans l'<strong>environnement d'aperçu</strong> ; faites-vous assister par un agent dans <strong>My Sessions</strong> pour diagnostiquer les cas limites, puis fusionnez une fois confirmé.</p>
        </div>
      </div>
    </div>
  </div>
</div>

## Quatre règles essentielles pour concevoir la solution

<p class="sbp-desc">La qualité d'exécution est plafonnée par la qualité de l'entrée préparée à l'étape 1. Respectez ces quatre règles :</p>

<div class="sbp-grid-2">
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Règle 01</span>
      <div class="sbp-rule-title">Ne laisser aucun contexte de côté</div>
    </div>
    <p>Chaque tâche s'exécute de manière isolée et ne peut pas deviner les décisions implicites d'une session si elles ne figurent pas dans sa description.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">À faire</span>Rendre la fiche autonome : objectif, périmètre, hors-périmètre et critères d'acceptation.</div>
      <div><span class="sbp-no">À éviter</span>Écrire un titre d'une ligne en espérant que la tâche devine les règles et contraintes.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Règle 02</span>
      <div class="sbp-rule-title">Arrêter le plan sans point ouvert ; éviter les gros documents et archives ZIP</div>
    </div>
    <p>Tranchez chaque décision sans aucun élément « à confirmer / TBD » avant le démarrage. Rédigez la logique clé, les règles de champs et les critères d'acceptation directement dans le corps de la tâche, avec au plus un prototype léger.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">À faire</span>Mettre le plan finalisé directement dans la tâche (zéro TBD) + un prototype léger sur une page.</div>
      <div><span class="sbp-no">À éviter</span>Démarrer avec des questions ouvertes ou déposer un gros document ou une archive <code>.zip</code>.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Règle 03</span>
      <div class="sbp-rule-title">Ne pas coller directement de liens externes</div>
    </div>
    <p>Les runtimes isolés ne disposent pas de votre session personnelle pour lire des liens protégés, et les documents externes peuvent évoluer au fil du temps.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">À faire</span>Synthétiser d'abord les sources externes dans <strong>My Sessions</strong> puis coller les conclusions validées dans la tâche.</div>
      <div><span class="sbp-no">À éviter</span>Coller des URL de wiki, de documents ou de Figma comme unique spécification.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Règle 04</span>
      <div class="sbp-rule-title">Respecter les conventions frontend NocoBase dans les prototypes</div>
    </div>
    <p>Alignez les prototypes sur le système d'interface existant dès le départ pour éviter les ruptures visuelles, les composants redondants et les reprises.</p>
    <div class="sbp-pills" aria-label="Conventions frontend NocoBase">
      <span class="sbp-pill">Composants shadcn/ui</span>
      <span class="sbp-pill">Tokens sémantiques</span>
      <span class="sbp-pill">Action principale unique dans PageHeader</span>
      <span class="sbp-pill">DataTable + menu … par ligne</span>
      <span class="sbp-pill">Sheet / Dialog / AlertDialog</span>
    </div>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">À faire</span>Réutiliser les mises en page, composants et tokens standards pour traduire le prototype sans perte.</div>
      <div><span class="sbp-no">À éviter</span>Inventer un style sur mesure en conflit avec le reste de l'application.</div>
    </div>
  </div>
</div>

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
    </tbody>
  </table>
</div>

## Modèle réutilisable de description de tâche

<p class="sbp-desc">Une fois la conception finalisée sans point ouvert dans <strong>My Sessions</strong>, utilisez ce modèle pour garder un contexte complet et fournir des critères clairs à l'auto-contrôle du filtre 1.</p>

```markdown title="Modèle de description de tâche (Markdown)"
## Contexte et objectif
- Problème à résoudre et résultat attendu (une phrase sur la valeur principale)

## Plan d'implémentation (arrêté, sans point en suspens)
- Pages / modules / API / tables concernés : lister explicitement
- Règles métier clés et logique d'interaction (entièrement arrêtées, zéro TBD) :
  1. Règle 1 (champs clés, transitions d'état, permissions)
  2. Règle 2 (messages de validation, états vides, cas limites)

## Hors périmètre (Out of Scope)
- Lister explicitement ce qui ne doit pas changer pour éviter toute dérive

## Prototype léger (optionnel)
- Joindre un prototype concis sur une seule page respectant les conventions frontend NocoBase (shadcn/ui, tokens sémantiques, mise en page standard)
- Ne pas joindre de spécifications volumineuses, d'archives ZIP ni de liens externes restreints

## Critères d'acceptation (auto-contrôle dans la tâche + validation en aperçu)
1. [Comportement] Comportement concret, vérifiable et résultat attendu
2. [UI / conventions] Conforme aux conventions frontend NocoBase en thèmes clair/sombre et sur écrans étroits
3. [Cas limites / permissions] Les saisies invalides et accès non autorisés se comportent comme spécifié
4. [Livraison] Les contrôles requis passent et l'environnement d'aperçu permet de vérifier tous les points ci-dessus
```

<div class="sbp-summary" aria-label="Résumé rapide">
  <div class="sbp-summary-item">
    <strong>My Sessions = Réfléchir &amp; décider</strong>
    <span>Clarifiez les besoins, analysez les causes, arrêtez les plans et préparez l'acceptation ici.</span>
  </div>
  <div class="sbp-summary-item">
    <strong>My Tasks = Sous-agent d'exécution</strong>
    <span>Envoyez uniquement des plans arrêtés et des directives concrètes — ni bavardage ni questions ouvertes.</span>
  </div>
  <div class="sbp-summary-item">
    <strong>Entrée propre = Réussite du premier coup</strong>
    <span>Zéro point en suspens, contexte complet, ni archives lourdes ni liens bruts, prototypes alignés sur les règles UI NocoBase.</span>
  </div>
</div>
