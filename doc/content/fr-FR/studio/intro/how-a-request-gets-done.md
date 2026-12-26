---
title: Comment une demande est livrée
metaDescription: Suivez de bout en bout l'ajout de la notation et des niveaux fournisseurs dans Studio, de la clarification des règles métier et du prototype HTML jusqu'à la revue inter-modèles, la réception sur aperçu et la mise en version.
---

Obtenir des livrables fiables et de haute qualité d'une équipe d'agents dans Studio ne consiste pas à tout déléguer en espérant que l'IA devine juste. Tout repose sur des **frontières claires entre humains et IA** :

- **Ce que l'IA fait très bien** : explorer une base de code existante, rédiger une conception technique, écrire le code frontend et backend avec ses tests automatisés, exécuter les contrôles, mener une revue indépendante inter-modèles et itérer vite sur des retours factuels.
- **Ce qui appartient aux humains** : définir les objectifs métier et le périmètre, valider les prototypes d'interface et les détails d'interaction, trancher les exceptions de règles, tester dans l'aperçu en direct sous de vrais rôles métier et décider du moment de la mise en production.

Suivez Jordan, responsable achats, lors de l'ajout de la fonctionnalité **Notation et niveaux fournisseurs** (**Supplier scoring and tiers**) dans une application de gestion des fournisseurs — un parcours concret pensé pour limiter au maximum les reprises.

::figure request-lifecycle | De la clarification des règles et des prototypes jusqu'à la publication d'une version, chaque décision et chaque exécution restent rattachées à la même tâche

## Clarifier la demande

C'est l'étape qui pèse le plus sur le résultat final. Lancer une consigne vague comme « crée la notation des fournisseurs et les validations » oblige les agents à inventer les règles et l'ergonomie manquantes, ce qui entraîne des reprises coûteuses au moment de la réception.

Avant de lancer le développement, alignez-vous sur trois points avec un Runner Agent dans **My Sessions** (selon la même démarche que [Développement continu et collaboration](../../manual/agent/workflow.md#align-on-scope-and-prototype-in-html) dans le manuel NocoBase) :

1. **Délimiter par boucle métier et énoncer des faits métier, pas des détails d'implémentation** : inutile de concevoir les tables ou les API à la place de l'agent, mais précisez qui utilise la fonctionnalité, comment les règles sont calculées, comment traiter les cas limites, si les données historiques sont concernées et ce qui valide l'acceptation. Jordan confirme :
   - **Pondérations de la note** : 40 % respect des délais de livraison, 40 % taux de conformité qualité et 20 % prix, convertis en niveaux A, B et C.
   - **Règle par défaut pour les nouveaux fournisseurs** : sans historique de commandes, un nouveau fournisseur démarre au niveau B et est reclassé selon sa note après trois mois de collaboration.
   - **Limite de périmètre** : les contrôles d'approbation s'appliquent uniquement aux nouvelles commandes des fournisseurs de niveau C ; les commandes historiques ne sont pas relancées en approbation.
2. **Construire d'abord un prototype HTML autonome pour les sujets d'interface** : les colonnes d'un tableau, l'emplacement d'un badge de niveau et le comportement des filtres sont difficiles à cadrer uniquement par écrit. Demandez à l'agent de produire un prototype HTML en un seul fichier et ouvrez sa **Page preview** interactive directement dans la session Studio ou dans la pièce jointe de la tâche (voir [Base de connaissances](../project/knowledge-base.md)). Affinez la densité d'information et les interactions sur une vraie interface avant d'écrire la moindre ligne de code de production.
3. **Relire la description de la tâche avant de démarrer** : une fois les règles, le prototype et les scénarios d'acceptation arrêtés, demandez à l'agent de les structurer dans la tâche **PUR-23, Supplier scoring and tiers**. Jordan vérifie le contenu et clique sur **Start** pour confier l'exécution à l'Agent coordinateur.

![Le Runner Agent transforme les règles confirmées et le prototype en une tâche prête à être relue avant démarrage](https://static-docs.nocobase.com/v3/studio/sessions-active-en-20261225.webp)

Pour les demandes plus modestes et déjà bien cadrées, vous pouvez aussi créer directement une tâche depuis un formulaire. Consultez [Soumettre une demande](../use/raise-a-request.md).

## Conception et confirmation des règles

Lorsqu'une évolution touche aux modèles de données, aux comportements transverses ou aux permissions, l'Agent coordinateur confie d'abord la rédaction d'un plan d'implémentation à un agent reconnu pour son raisonnement architectural. Cet agent consulte la politique d'achats et la grille de notation dans la base de connaissances afin d'identifier les modules à modifier et de réutiliser les briques d'approbation natives de NocoBase plutôt que de coder à l'aveugle.

![L'Agent coordinateur confie la conception à un agent orienté raisonnement avec la documentation métier et les critères de vérification](https://static-docs.nocobase.com/studio-en-req-dispatch-20261111-normal-2x.webp)

**L'IA s'arrête et pose une question lorsqu'une règle métier fait défaut** : pendant la conception, l'agent remarque que la politique d'achats actuelle indique seulement que « les commandes supérieures à 50 000 $ exigent l'approbation du responsable achats », sans rien préciser pour les commandes inférieures à 50 000 $ passées auprès d'un fournisseur de niveau C. Plutôt que de supposer, l'Agent coordinateur passe la tâche à **Blocked** et affiche une carte **Needs you** en haut de **My Tasks**.

Jordan répond par une décision métier claire (en cas d'hésitation sur un arbitrage, demandez à l'agent de lister les options avec leurs avantages et inconvénients avant de trancher) :

> Toutes les commandes passées auprès de fournisseurs de niveau C nécessitent une approbation, quel que soit leur montant. Les autres fournisseurs continuent de suivre le seuil de montant.

![La carte Needs you présente la règle métier en attente de confirmation par le responsable](https://static-docs.nocobase.com/studio-en-req-blocked-20261111-normal-2x.webp)

Dès que Jordan répond, l'Agent coordinateur reprend la tâche et lance l'implémentation auprès d'un Agent d'exécution.

## Développement

L'Agent d'exécution travaille dans un espace de travail et une branche isolés sur un runtime. Il s'appuie sur les capacités de données, de permissions et d'approbation de NocoBase pour implémenter le calcul de note, la mise à jour de la liste fournisseurs et les contrôles d'approbation de commande, ajoute des tests automatisés et ouvre une PR.

![La fiche tâche affiche l'état d'exécution actif, les notes de livraison et l'ensemble de l'activité collaborative](https://static-docs.nocobase.com/v3/studio/task-detail-en-20261225.webp)

Dès l'ouverture de la PR, les contrôles automatisés configurés sur le dépôt se lancent. Si la première exécution de tests détecte que « les nouveaux fournisseurs ont un niveau vide au lieu de démarrer au niveau B », l'Agent coordinateur renvoie immédiatement les journaux d'erreur à l'Agent d'exécution jusqu'à ce que tous les contrôles passent — sans qu'un humain ait besoin de surveiller un terminal.

## Revue et réception

Une fois les contrôles automatisés au vert, l'Agent coordinateur sollicite un modèle d'un **autre fournisseur** pour mener une revue inter-modèles indépendante de la PR, centrée sur les formules de calcul, les risques d'élévation de privilèges, les cas limites et la couverture de tests, afin d'éviter les angles morts d'un modèle unique.

![L'Agent d'exécution corrige les anomalies détectées par les contrôles et un modèle d'un autre fournisseur réalise une revue indépendante](https://static-docs.nocobase.com/studio-en-review-thread-20261111-normal-2x.webp)

Lorsque les contrôles et la revue sont tous deux validés, la tâche passe à **In Review**, accompagnée d'un rapport de livraison résumant les changements métier, les résultats de vérification et les éventuels points non vérifiés.

![Le rapport de livraison résume les évolutions métier et les résultats de vérification afin que le responsable puisse fusionner ou renvoyer la tâche](https://static-docs.nocobase.com/studio-en-req-accept-20261111-normal-2x.webp)

**Des tests automatisés au vert ne garantissent pas que le comportement métier soit exact — vérifiez toujours vous-même dans l'aperçu en direct** :

1. **Tester les parcours clés dans l'aperçu de PR** : ouvrez l'aperçu en direct directement depuis la page de la tâche et vérifiez que l'interface correspond au prototype HTML validé (voir [Aperçus de PR](../configure/pr-previews.md)).
2. **Changer de rôle métier pour vérifier les permissions** : ne vous contentez pas de cliquer en tant qu'administrateur avant de fusionner. Jordan se connecte en tant qu'acheteur standard pour soumettre une commande test de 10 000 $ chez un fournisseur de niveau C (en vérifiant qu'elle part bien en approbation chez le responsable achats) puis une commande de 10 000 $ chez un fournisseur de niveau A (en vérifiant qu'elle passe directement), et contrôle ensuite si les rôles restreints peuvent voir ou modifier les champs de notation.
3. **Renvoyer la tâche avec des faits précis** : en cas de comportement inattendu, cliquez sur **Send back** et indiquez quatre éléments — **le compte utilisé, les étapes suivies, ce que vous avez réellement observé et ce que vous attendiez**. Évitez les remarques vagues comme « ça ne marche pas » ; un retour factuel permet généralement à l'agent de corriger le problème en une seule passe.

![La carte d'aperçu de PR affiche l'état du build, le lien d'aperçu et les identifiants de connexion](https://static-docs.nocobase.com/studio-en-req-preview-20261111-normal-2x.webp)

Une fois tout vérifié, Jordan clique sur **Merge**. La PR est fusionnée dans la branche principale et la tâche passe automatiquement à **Done**. Pour plus de détails, consultez [Valider et fusionner](../use/accept.md) et [Suivre l'avancement](../use/follow-progress.md).

## Mise en version et capitalisation

Après la fusion, la CI du dépôt déploie les derniers changements sur l'environnement de test. Dans **Releases**, le chef de projet passe en revue les tâches prêtes et inclut cette évolution dans la version **v1.4.0**. Une fois la **v1.4.0** déployée par l'équipe sur son serveur de production et la version de production enregistrée dans Studio, la demande apparaît clairement comme livrée en production. Consultez [Versions](../release/overview.md).

![L'écran Releases relie l'environnement de test, la version v1.4.0 et l'enregistrement de la version de production](https://static-docs.nocobase.com/studio-en-supplier-releases-20261111-normal-2x.webp)

En parallèle, la règle confirmée (« toutes les commandes des fournisseurs de niveau C nécessitent une approbation quel que soit le montant ») ainsi que l'origine des pondérations sont inscrites dans la [Mémoire de projet](../project/project-memory.md) et fusionnées avec la PR, tandis que les politiques durables et les documents de référence vivent dans la [Base de connaissances](../project/knowledge-base.md). La prochaine fois qu'un membre demandera d'« ajuster les conditions de paiement selon le niveau du fournisseur », l'équipe d'agents réutilisera automatiquement ces règles — même si le responsable de la tâche ou le modèle sous-jacent change.

![La mémoire de projet conserve la règle d'approbation du niveau C et la source des pondérations de notation](https://static-docs.nocobase.com/studio-en-supplier-memory-20261111-normal-2x.webp)
