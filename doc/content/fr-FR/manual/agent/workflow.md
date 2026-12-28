---
title: Développement continu et collaboration
metaDescription: "Gardez votre application NocoBase fiable au fil des itérations avec des agents de code : prototypez d'abord en HTML, vérifiez dans le navigateur, pérennisez les règles du projet et pratiquez la revue croisée entre modèles."
---

Développer la première fonctionnalité n'est qu'un début. Un véritable logiciel métier évolue en permanence au rythme des changements de règles, des passages de relais et de la maintenance sur la durée. Suivre cette méthode limite les reprises, détecte tôt les écarts métier ou de permissions et rend la collaboration sur plusieurs sessions prévisible.

<span id="align-on-scope-and-prototype-in-html"></span>
## Cadrer le périmètre et prototyper en HTML

Évitez de condenser tout un système dans un seul prompt. Découpez le travail par module métier et livrez un périmètre clair à la fois :

1. **Alignez-vous d'abord sur les règles métier** : discutez des rôles, des données, des flux et des permissions avec votre agent de code. Pour les projets plus ambitieux, vous pouvez consigner les décisions validées dans une note de conception (comme `docs/design.md`) et y faire référence depuis `AGENTS.md` afin que les sessions suivantes puissent la consulter — c'est une bonne pratique utile, pas une obligation.
2. **Générez un prototype HTML avant de coder (fortement recommandé)** : il est difficile de trancher la mise en page, la densité des colonnes ou les interactions d'un formulaire uniquement par texte. Demandez à votre agent de code un **prototype HTML en un seul fichier** que vous pouvez ouvrir et manipuler directement dans le navigateur, ajustez l'interface jusqu'à obtenir le bon rendu, puis lancez seulement l'implémentation réelle du frontend et du backend.
3. **Validez un plan avant toute modification d'envergure** : avant chaque nouvelle fonctionnalité ou évolution majeure, demandez à l'agent de détailler ce qu'il prévoit de modifier, les questions ouvertes et sa méthode de vérification.

## Vérifier dans le navigateur et formuler des retours factuels

Des tests automatisés au vert ne garantissent pas que les règles métier ou les permissions soient exactes. Vérifiez toujours dans l'application en cours d'exécution :

- **Testez avec de vrais rôles métier** : ne vous limitez pas au compte administrateur système. Connectez-vous avec un rôle standard pour vérifier les menus masqués, l'isolation des données par ligne et le blocage des actions sensibles.
- **Signalez les anomalies avec des faits** : communiquez quatre informations — **le compte utilisé, les étapes suivies, le résultat observé et le résultat attendu** — plutôt qu'un retour vague.
- **Committez après chaque jalon** : des commits Git ciblés facilitent la relecture des diffs comme les retours en arrière.

## Pérenniser les règles et passer le relais à de nouvelles sessions

Démarrez une nouvelle session d'agent de code une fois une tâche achevée, plutôt que de laisser un même fil accumuler du bruit :

- **Enregistrez les conventions récurrentes** : stockez les règles transversales du projet (formats de numérotation, règles d'arrondi, seuils de remise, etc.) dans `.agents/rules/` et référencez-les dans `AGENTS.md`. Chaque nouvelle session, développeur ou modèle les appliquera automatiquement.
- **Passez le relais proprement** : dans une nouvelle session, demandez à l'agent de lire `AGENTS.md`, les éventuelles notes de conception et les commits récents afin de résumer l'avancement avant d'aborder la tâche suivante.

## Relire le code avec un second modèle

Un modèle unique peut passer à côté de ses propres angles morts. Avant de fusionner ou de publier des modifications importantes, ouvrez une session de revue en lecture seule avec un modèle issu d'un autre fournisseur :

```prompt
Relis les modifications non committées actuelles au regard de AGENTS.md. Vérifie les frontières de permissions, l'intégrité des données et les bugs potentiels. Liste tes constats par niveau de gravité sans modifier le code.
```

Corrigez les problèmes avérés, relancez les tests et vérifiez les parcours concernés dans le navigateur.

## Étapes suivantes

- Vérifier la réutilisation des capacités intégrées et personnaliser localement les écrans standard : [Réutiliser et personnaliser les capacités intégrées](built-in-capabilities.md)
- Copier des prompts prêts à l’emploi par étape de développement et d’exploitation : [Prompts courants](prompts.md)
