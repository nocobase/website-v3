---
title: Versions et mises en ligne
description: Comprenez le fonctionnement des versions de validation, activez une validation, vérifiez avant mise en ligne, basculez, revenez en arrière et supprimez des versions, livrez via Git sur chaque environnement et synchronisez les changements effectués en ligne.
---

NocoBase 3 regroupe dans une version autonome l'ensemble des éléments d'une validation : champs du formulaire, permissions des nœuds, diagramme de flux, règles d'affectation des intervenants, surcharges de notifications et hooks de données métier.

Lorsque vous modifiez une validation, les changements s'enregistrent dans une nouvelle version sans perturber la version active, et un administrateur contrôle puis décide de l'activer. Les demandes déjà initiées se terminent selon leur version d'origine.

<span id="version-states"></span>
## États d'une version

Une validation peut comporter plusieurs versions :

| État | Signification |
| --- | --- |
| Current (Active) | Les nouvelles demandes suivent cette version ; une seule est active à la fois |
| Candidate | Prête, pas encore activée comme version active |
| Used (Utilisée) | A déjà reçu des demandes ; non modifiable, mais peut toujours être réactivée |

Dès qu'une version a reçu une demande, elle ne peut plus être modifiée. Les demandes en cours s'achèvent selon ses règles, et celles des demandes terminées restent consultables à tout moment. Pour faire évoluer le flux :

- **Pro** : cliquez sur **Copy as new version** et modifiez la copie.
- **Community** : demandez à un Agent local de modifier la validation dans le dépôt. Un nouveau déploiement produira une nouvelle version candidate.

![Historique des versions : la V2 est un brouillon en attente d'activation avec les actions comparer, dupliquer, exporter, utiliser ou supprimer, et la V1 est la version active](https://static-docs.nocobase.com/v3/manual/foundation/approvals/version-history-20261225.webp)

<span id="enable-an-approval"></span>
## Activer une validation

**Enable** détermine si les utilisateurs peuvent initier la validation. **Use this version** détermine quelle version suivent les nouvelles demandes. Les deux commandes sont indépendantes.

- Sur une validation nouvellement créée, la V1 est déjà la version active. Vérifiez-la puis cliquez sur **Enable** dans l'en-tête pour permettre aux utilisateurs de la démarrer. En édition Pro, vous pouvez effectuer les deux en une fois en cochant **Also enable this approval flow** lors de la confirmation d'utilisation de la V1.
- Désactiver une validation empêche uniquement de nouvelles soumissions ; les demandes déjà en cours poursuivent leur parcours jusqu'à leur terme.

![La boîte de confirmation Pro lors de la première activation de la V1, avec l'option Also enable this approval flow cochée](https://static-docs.nocobase.com/v3/manual/foundation/approvals/enable-version-20261225.webp)

## Vérifier avant la mise en ligne

Avant d'activer une nouvelle version, assurez-vous qu'elle répond exactement à votre besoin :

- **Community** : demandez à un Agent local de vérifier la validation et d'exécuter les tests automatisés, puis relisez le diff et les résultats qu'il rapporte.
- **Pro** : suivez ces trois vérifications dans le concepteur.

1. **Simuler** : saisissez des données types pour contrôler les étapes traversées et les intervenants résolus. Aucune demande n'est créée.
2. **Exécuter les tests** : ouvrez **More actions › Test results**, cliquez sur **Run tests** et vérifiez qu'aucun test n'échoue.
3. **Comparer** : dans **Version history**, cliquez sur **Compare with current** à côté de la nouvelle version pour examiner les changements sur le flux, les intervenants et les accès aux données.

![Comparaison de la V2 avec la V1 : changements classés par nœuds, paramètres, textes et fichiers](https://static-docs.nocobase.com/v3/manual/foundation/approvals/compare-versions-20261225.webp)

Une fois tout vérifié, cliquez sur **Use this version**.

<span id="switch-and-roll-back"></span>
## Basculer et revenir en arrière

Changer de version ou revenir à une version précédente suit exactement la même procédure. Cette opération exige la permission « Manage approval flows » et ne peut pas être exécutée par un Agent :

1. Ouvrez l'**historique des versions (Version history)** de la validation et repérez la version candidate ou antérieure souhaitée.
2. Vérifiez les modifications, les intervenants et les résultats des tests.
3. Cliquez sur **Use this version** et confirmez.

Les demandes initiées à partir de cet instant suivent cette version. Un formulaire d'initiation déjà ouvert n'en tient compte qu'après actualisation.

Avant confirmation, l'édition Pro récapitule les différences par rapport à la version active, les données métier lues ou écrites et les derniers résultats de tests :

![La boîte de confirmation Pro après un clic sur Use this version, présentant le résultat des tests et un résumé des changements par rapport à la version active](https://static-docs.nocobase.com/v3/manual/foundation/approvals/use-version-20261225.webp)

En édition Community, une version antérieure qui lit ou écrit des données métier peut signaler qu'elle doit être recompilée. Indiquez alors à un Agent local :

```prompt
Restaure la validation de note de frais au contenu de la V1, vérifie-la et recompile-la. Je souhaite réutiliser cette version.
```

Une fois la version redéployée, activez-la dans l'historique des versions.

## Supprimer des versions

- Vous pouvez supprimer les versions candidates qui n'ont jamais été utilisées, mais ni la version active ni une version ayant déjà reçu des demandes.
- Supprimer une version candidate issue d'un déploiement revient à écarter cette livraison : elle ne réapparaîtra pas au redémarrage suivant. Pour la récupérer, demandez à l'Agent d'appliquer un changement et de livrer à nouveau.
- Vous pouvez aussi supprimer une validation entière tant qu'elle n'a reçu aucune demande. Si elle figure encore dans le dépôt, le démarrage suivant la réimportera : pensez à demander à l'Agent de la retirer aussi du dépôt.

<span id="git-delivery"></span>
## Livraison via Git

Les validations résident dans le même dépôt que le reste de l'application et sont déployées avec elle. Le processus est identique en Community et en Pro :

1. **Modifier** : un Agent local met à jour la validation, puis la vérifie et la teste.
2. **Fusionner** : relisez le diff et les résultats des tests, puis commitez et fusionnez.
3. **Déployer** : au démarrage de l'application, une validation modifiée arrive sous forme de version candidate, et une validation toute neuve devient V1.
4. **Activer** : un administrateur vérifie le résultat dans l'environnement cible, puis active la version candidate ou la nouvelle validation.

La livraison respecte trois règles :

- **Tout arrive en tant que version candidate** : le déploiement crée uniquement des versions candidates et ne remplace jamais la version active. Une validation inchangée ne crée aucune nouvelle version.
- **Les intervenants sont propres à chaque environnement** : le flux est livré avec le code, mais les intervenants sont configurés dans chaque environnement.
- **Les modifications en ligne reviennent d'abord dans le dépôt** : synchronisez dans Git toute validation modifiée depuis le concepteur avant la livraison suivante.

### Règles d'importation au démarrage

L'exécution de `pnpm build` revérifie et empaquette automatiquement toutes les validations — vous n'avez pas besoin de lancer les commandes d'ingénierie manuellement (pour les commandes de build et de vérification, voir [Référence développeur › Commandes locales et vérification de build](reference/cli.md#commandes-dingénierie-locales-et-vérification-de-build)). À chaque démarrage, l'application contrôle automatiquement toutes les validations présentes dans le répertoire de déploiement :

- **Nouvelle validation** : importée en V1 et définie comme version active, tout en restant désactivée.
- **Livraison modifiée** : crée une nouvelle version candidate (ou réutilise une candidate identique) sans modifier la version active.
- **Livraison inchangée** : ignorée ; les modifications limitées au SHA de commit ou aux tests ne créent pas de nouvelle version.
- **Validation en erreur** : consignée au démarrage tout en laissant intacte la version active et en poursuivant l'import des autres validations.

Supprimer une version candidate livrée écarte cette livraison afin que les redémarrages suivants ne la recréent pas. Pro affiche les résultats d'import sous **Git deliveries** ; en Community, consultez les journaux de démarrage ou exécutez `nocobase-app approvals versions list <key> --json`.

### Consulter les livraisons

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Dépliez **Git deliveries** dans **Version history** pour consulter la date, le commit et la version générée à chaque déploiement. Si aucune version n'a été créée, la raison est précisée.

![Historique des versions avec Git deliveries déplié : les versions candidates importées en haut, la V3 en attente d'activation et la V2 active ci-dessous](https://static-docs.nocobase.com/v3/manual/foundation/approvals/git-deliveries-20261225.webp)

<span id="handlers-in-several-environments"></span>
### Intervenants dans plusieurs environnements

Le flux est déployé avec l'application, mais les intervenants sont choisis dans chaque environnement : par exemple, des comptes de test valident en préproduction et le vrai responsable valide en production.

- **Privilégiez les rôles** : lorsqu'une personne arrive ou change de poste, il suffit de mettre à jour les membres du rôle sans toucher au flux.
- **Lorsqu'une personne précise est indispensable** : en Pro, un utilisateur disposant de la permission « Configure approval participants » la sélectionne dans le concepteur de l'environnement cible. En Community (ou depuis un terminal), affectez les intervenants sur les versions non utilisées via l'[App CLI](../cli-and-mcp.md).
- **Ne placez pas de vrais utilisateurs dans le dépôt** : ne placez que des comptes de test dans `env.json` (utilisez des identifiants de test clairement distincts des vrais comptes de production afin qu'ils ne correspondent jamais par erreur).

Les personnes déjà désignées en ligne sont conservées ; une nouvelle livraison ne renseigne que les étapes restées vides. Une version à laquelle il manque un intervenant ne peut pas être activée. Avant d'activer une version livrée, contrôlez ses intervenants :

- **Pro (ou un Agent connecté à l'App CLI)** : demandez à l'Agent d'effectuer un contrôle en lecture seule pour détecter les comptes manquants ou désactivés :

  ```prompt
  Vérifie la version candidate de la validation d'achat d'équipement. Manque-t-il un intervenant à une étape, ou une étape pointe-t-elle vers un compte erroné ou désactivé ? Fais uniquement la vérification, ne modifie rien, et liste ce que je dois corriger.
  ```

- **Community via l'App CLI** : connectez-vous à `nocobase-app` pour l'environnement cible, recherchez les ID utilisateur, inspectez la `revision` de la version et les étapes manquantes (vérifiez également `unknownUsers` dans les journaux de démarrage), puis affectez les intervenants :

  ```bash
  nocobase-app approvals people list --q mike
  nocobase-app approvals versions get expense-claim 2 --json
  nocobase-app approvals versions env set expense-claim 2 --revision 0 --nodes '{"mgr":{"users":["<ID utilisateur>"]}}'
  ```

### Synchroniser les modifications en ligne

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Les ajustements effectués dans le concepteur ne sont pas réécrits automatiquement dans le dépôt. Activer telle quelle la version candidate du déploiement suivant écraserait vos changements en ligne : rapatriez-les d'abord dans le dépôt.

**Depuis la production**

1. En production, ouvrez la version active et cliquez sur **More actions › Export package** pour télécharger une archive ZIP.
2. Placez cette archive dans le répertoire source de l'application et envoyez à un Agent local :

   ```prompt
   Voici la validation de note de frais exportée depuis la production. Compare-la avec la version du dépôt et fusionne les modifications faites en ligne, sans rapatrier de vrais utilisateurs. Vérifie ensuite le flux, lance les tests, et indique-moi où les deux versions différaient et comment tu as résolu les conflits éventuels.
   ```

3. Relisez le diff, fusionnez et déployez, puis activez la nouvelle version candidate en production.

Il est déconseillé de connecter directement un environnement de développement à la base de données de production pour fusionner des changements.

**Depuis une base de développement locale**

Si un flux a été modifié dans le concepteur de votre application locale, demandez à un Agent local :

```prompt
J'ai modifié la validation de note de frais dans le concepteur de mon application locale. Synchronise la version active vers le dépôt sans perdre les changements déjà présents dans le dépôt.
```

L'Agent utilise `pull` en arrière-plan pour rapatrier la version dans le dépôt et `push` pour réécrire les modifications du dépôt dans la base de développement locale — vous n'avez pas besoin d'exécuter ces commandes manuellement. Si les deux côtés ont évolué, l'Agent liste les conflits afin que votre équipe tranche ce qu'il faut conserver. Pour les commandes de synchronisation manuelles, consultez [Référence développeur › Synchroniser les fichiers locaux avec une version](reference/cli.md#synchroniser-les-fichiers-locaux-avec-une-version).
