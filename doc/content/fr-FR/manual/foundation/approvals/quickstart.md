---
title: Démarrage rapide
description: Créez une validation de note de frais avec l'édition Community. Décrivez-la à un Agent, activez-la, puis initiez et approuvez une demande. Installez Pro dès que vous en avez besoin.
---

Créez une validation de note de frais avec l'édition Community, depuis sa génération et son activation jusqu'à l'approbation complète d'une demande. Avant de commencer, préparez :

- Une application NocoBase 3 et son répertoire source, ainsi qu'un Agent capable d'intervenir dans ce répertoire, comme Claude Code ou Codex.
- Des comptes dans l'application : un administrateur, un collaborateur, un responsable, un réviseur financier et un comptable fournisseurs.

Le résultat correspond à l'application d'exemple [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim), que vous pouvez consulter à titre de comparaison tout au long du guide.

## Décrire votre besoin à l'Agent

Dans le répertoire source de l'application, envoyez la demande suivante à l'Agent en remplaçant les identifiants par les comptes présents dans votre application :

```prompt
Crée une validation de note de frais. Les collaborateurs renseignent un titre, un type de dépense (déplacement, repas ou fournitures de bureau), un montant en dollars américains, la date et une description. Le responsable valide en premier. Si le montant dépasse 1 000 dollars, la finance valide ensuite. Une fois la demande approuvée, envoie une copie à la comptabilité fournisseurs. Le responsable est mike, la finance est fiona et la comptabilité fournisseurs est carol.
```

L'Agent active le plugin Approvals, crée le circuit de validation, exécute les contrôles et les tests, puis vous présente :

- le nom de la validation et le résultat des contrôles et des tests ;
- les détails non précisés dans le prompt qu'il a complétés selon les pratiques courantes ;
- les décisions qui requièrent encore une confirmation humaine, comme l'attribution d'une étape.

Demandez ensuite à l'Agent de redémarrer l'application : la nouvelle validation apparaît dans la gestion des validations.

Pour activer uniquement le plugin, demandez « Active le plugin Approvals pour moi ». Pour exécuter les commandes vous-même, consultez [Installation et enregistrement manuels](../../../core/using-plugins/approvals/index.md).

## Activer la validation

La V1 d'une nouvelle validation est déjà définie comme version active, mais la validation n'est pas encore activée et personne ne peut donc la démarrer :

1. En tant qu'administrateur, ouvrez **System settings › Approvals** et, dans l'onglet **Flows**, ouvrez la validation fraîchement créée (**Expense claim** dans l'exemple).
2. Vérifiez les champs, le flux et les intervenants.
3. Cliquez sur **Enable** dans l'en-tête.

![L'onglet Flows de la gestion des validations, listant la catégorie, la version active et le statut de chaque circuit](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-flows-20261225.webp)

## Traiter une première demande

1. Connectez-vous avec le compte collaborateur, ouvrez **Approvals** dans le menu principal, cliquez sur **Start an approval** et sélectionnez la note de frais.
2. Remplissez le formulaire, vérifiez les étapes et les intervenants affichés à droite, puis cliquez sur **Submit**.

   ![Le formulaire d'initiation de note de frais, affichant à droite les étapes numérotées correspondant au montant saisi](https://static-docs.nocobase.com/v3/manual/foundation/approvals/start-form-20261225.webp)

3. Connectez-vous en tant que responsable, ouvrez la demande dans **Waiting for me**, saisissez un commentaire puis cliquez sur **Approve**.
4. Si le montant dépasse 1 000 dollars, approuvez une seconde fois avec le compte finance.
5. De retour sur le compte du collaborateur, **Started by me** indique que la demande est approuvée. La comptabilité fournisseurs la retrouve dans **Copied to me**.

Pour aller plus loin, découvrez comment [concevoir un flux avec un Agent](design-with-agent.md) pour vos vrais cas métier, ou comment [livrer des validations vers d'autres environnements avec Git](versions.md#git-delivery).

<span id="install-pro-optional"></span>
## Installer Pro (facultatif)

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Installez l'édition Pro lorsque vous avez besoin du concepteur visuel, de l'Agent en ligne, des transferts, de la délégation ou de l'impression. Préparez :

- une licence commerciale NocoBase ;
- [le registre de paquets commerciaux configuré](../../operations/upgrade.md#passer-à-professional-ou-enterprise) sur la machine où s'exécute l'Agent. Les administrateurs doivent configurer le jeton directement et ne jamais l'envoyer à l'Agent.

Demandez ensuite à l'Agent :

```prompt
Installe le plugin Pro Approvals pour moi.
```

Après redémarrage, Pro est actif dès que le bouton **New approval** apparaît dans **System settings › Approvals**. Vos validations et demandes existantes sont conservées.

### Simuler des soumissions dans le concepteur

Reprenez la validation de note de frais créée plus haut pour tester le concepteur visuel Pro et la simulation à blanc :

1. Ouvrez la validation de note de frais dans **System settings › Approvals** afin d'accéder au concepteur de flux et vérifier l'étape responsable ainsi que la branche finance conditionnée au montant.

   ![Le diagramme de l'onglet Flow design : une revue responsable et une revue finance selon le montant, avec les paramètres du nœud de départ à droite](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261225.webp)

2. Cliquez sur **Simulate** dans l'en-tête, sélectionnez le compte collaborateur comme demandeur et saisissez `1500` pour le montant. Vérifiez à droite que le parcours traverse à la fois la revue responsable et la revue finance. Passez ensuite le montant à `800` et confirmez que seule l'étape responsable s'applique. La simulation ne crée aucune demande réelle.

   ![Simulation d'une soumission : après saisie des données, les étapes et intervenants traversés s'affichent](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-sim-20261225.webp)

### Ajouter des capacités Pro avec l'Agent en ligne

L'Agent en ligne s'appuie sur un modèle de chat. Commencez par [ajouter un fournisseur et activer un modèle de chat](../models.md#setup-and-operational-essentials) dans **System settings › AI › Model services**. Un nouvel Agent n'a par défaut aucune permission de gestion des validations : un administrateur doit donc également l'ouvrir dans **System settings › AI › Agents**, choisir **Custom scope** sous **Action permissions** et cocher « View approval flows » ainsi que « Manage approval flows » ; voir [Permissions et limites de l'Agent en ligne](design-with-agent.md#online-agent-permissions-and-limits). Utilisez ensuite l'Agent en ligne directement depuis le navigateur pour enrichir votre validation avec des fonctions Pro :

1. Dans le concepteur de la note de frais, cliquez sur **Ask Agent** et envoyez :

   ```prompt
   Passe le seuil de revue financière à 1 500 dollars et autorise la finance à ajouter des signataires pendant sa validation.
   ```

2. Comme la V1 a déjà reçu une demande, l'Agent en ligne la duplique dans un brouillon V2 et exécute les tests. Dans le concepteur, contrôlez le numéro de version, la nouvelle condition de montant et l'étape finance marquée `Changed`.

   ![Un brouillon V2 dans le concepteur, avec le numéro de version, la condition de montant et la revue financière mis en évidence](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-version-20261226.webp)

3. Consultez les résultats des tests, puis cliquez sur **Use this version** pour activer la V2. Lorsque la finance ouvre une tâche en attente dans le centre de validation, les actions Pro telles que **Transfer** et **Add signer** sont accessibles sous **More** sur la carte de tâche.

   ![La carte de tâche Pro dans le centre de validation à deux volets : le menu More propose Transfer, tandis que les actions personnalisées ou Add signer s'affichent lorsqu'elles sont activées sur l'étape](https://static-docs.nocobase.com/v3/manual/foundation/approvals/task-more-menu-20261225.webp)

## Étapes suivantes

- Concevoir et faire évoluer vos workflows de validation avec un Agent local ou en ligne : [Concevoir avec un Agent](design-with-agent.md)
- Configurer visuellement formulaires, conditions, intervenants et notifications de nœud : [Concepteur de flux](designer.md)
- Soumettre des demandes, traiter les tâches et imprimer les fiches au quotidien : [Centre de validation](center.md)
