---
title: "En quoi NocoBase diffère-t-il des plateformes low-code ?"
metaDescription: "Comprenez en quoi NocoBase 3 diffère des plateformes low-code traditionnelles en matière de vitesse de livraison, de plafond fonctionnel, de propriété du code, d'exécution et d'exploitation au quotidien."
deprecated: true
---

NocoBase 3 et les plateformes low-code ou no-code traditionnelles diffèrent fondamentalement par la manière dont le logiciel est construit, la vitesse à laquelle il est livré, son potentiel d'évolution et son mode d'exécution.

## Vitesse de livraison et plafond fonctionnel

- **Vitesse de livraison** : les plateformes low-code reposent encore sur des humains qui glissent-déposent des écrans, configurent des champs, rédigent des formules et branchent des règles à la main, ce qui reste chronophage dès que la logique métier se complexifie. Dans NocoBase 3, les agents de code écrivent du véritable code source métier sur un socle applicatif cohérent et peuvent faire avancer plusieurs demandes en parallèle 24 h/24 dans Studio, livrant les besoins courants pour validation en quelques heures.
- **Plafond fonctionnel** : les plateformes low-code sont contraintes par des composants prédéfinis, des modèles de données figés et des limites d'extension propriétaires, obligeant à des contournements ou se heurtant à des blocages face aux règles complexes, aux interfaces sur mesure ou aux intégrations profondes. NocoBase 3 produit du code source standard TypeScript, React et Node.js pratiquement sans plafond, permettant de bâtir des systèmes centraux complexes selon les pratiques d'ingénierie classiques.

## Propriété du code et exécution

- **Aucun enfermement propriétaire** : les applications développées sur des plateformes low-code dépendent généralement d'un runtime propriétaire et d'un format de métadonnées spécifique, ce qui les rend difficiles à maintenir ou à migrer hors de la plateforme. Dans NocoBase 3, votre code source métier réside directement dans votre propre dépôt Git, et vos développeurs peuvent reprendre la maintenance à tout moment. Voir [Des développeurs peuvent-ils reprendre une application créée avec l'IA ?](human-maintenance.md).
- **Exécution autonome après mise en ligne** : les applications NocoBase sont déployées sur vos propres serveurs et s'exécutent de manière autonome une fois publiées, sans que les requêtes métier quotidiennes ne transitent jamais par Studio. Voir [Les applications développées peuvent-elles être déployées et exécutées de manière autonome ?](independent-deployment.md).

## Exploitation au quotidien

Les plateformes low-code traditionnelles continuent de produire des logiciels classiques exploités manuellement par des humains, où la saisie de données, le routage de formulaires et le suivi des tâches dépendent entièrement d'actions manuelles.

Le socle applicatif de NocoBase 3 intègre nativement les connexions aux modèles, l'orchestration d'agents métier et une base de connaissances IA. Une fois le système en production, les agents métier peuvent traiter les opérations courantes 24 h/24 et 7 j/7 dans la limite des permissions de leur responsable et soumettre les décisions clés aux humains avec les éléments justificatifs. Voir [NocoBase Solution](https://www.nocobase.com/solutions/) et [Comment ajouter un assistant IA à mon application ?](business-ai.md).

Si vous utilisiez précédemment l'approche no-code de NocoBase 2 et souhaitez comprendre comment les versions 2.x et 3.x se comparent et dans quels cas choisir chacune, consultez [NocoBase 2 et NocoBase 3](from-v2.md).
