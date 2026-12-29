---
title: Présentation
description: Découvrez à quoi servent les validations et comment elles fonctionnent, les différences entre Community et Pro, comment démarrer et les guides recommandés selon votre rôle.
---

NocoBase 3 intègre un moteur de validations d'entreprise natif. Chaque validation dispose de son propre formulaire et peut interagir avec vos données métier. Les demandes sont routées selon l'organigramme et les règles métier, et le serveur applique strictement les permissions de champs à chaque étape. Les flux sont versionnés : déployer une nouvelle version ne perturbe jamais les demandes en cours.

Configurer des branches multicritères, des permissions par rôle et des liens avec les données nœud par nœud est long et source d'erreurs. NocoBase 3 associe donc les validations à l'orchestration par Agent : décrivez vos règles métier en langage naturel, et un Agent génère le formulaire, le flux, les permissions de champs et les tests automatisés qu'un administrateur n'a plus qu'à contrôler et activer.

![Le concepteur de validation, affichant la version active, un flux conditionnel selon le montant, ainsi que les réglages des valideurs et du mode d'approbation](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-designer-20261225.webp)

## Quand utiliser les validations ?

Congés, notes de frais, achats, contrats ou demandes de tampon officiel se prêtent tous aux circuits de validation. C'est la bonne approche dès lors qu'au moins l'un de ces besoins se présente :

- Une ou plusieurs personnes valident par étapes, avec conservation obligatoire des commentaires et des horodatages.
- Le parcours dépend de conditions métier, par exemple l'ajout d'une revue financière au-delà d'un certain montant.
- Chaque étape consulte ou modifie des champs différents (par exemple, seule la finance peut ajuster le montant).
- La décision finale doit mettre à jour des données métier, comme déduire un budget une fois un achat approuvé.

Si une seule personne se contente de marquer un enregistrement comme confirmé, un simple champ de statut dans la table métier suffit.

## Comment fonctionnent les validations ?

- **Un même moteur, deux modes de travail** : Community et Pro partagent le même moteur de validation et le même format de paquet de validation. Community utilise un Agent local dans le dépôt de l'application avec livraison via Git ; Pro ajoute le concepteur visuel dans le navigateur, l'Agent en ligne et les fonctions de collaboration d'entreprise sur ce même socle.
- **Orchestration par Agent** : décrivez vos exigences métier en langage naturel ; un Agent local ou en ligne conçoit le formulaire, le flux, les intervenants et les permissions de champs, puis lance les contrôles et tests avant de vous soumettre le résultat pour validation.
- **Immutabilité des versions utilisées** : dès qu'une version a reçu une demande, elle n'est plus modifiable et toute évolution passe par une nouvelle version. Les demandes déjà lancées vont jusqu'au bout selon leurs règles initiales.
- **Liaison optionnelle avec les données métier** : les données d'une demande sont stockées séparément, sans qu'il soit nécessaire de créer d'abord une table métier. Au besoin, des hooks lisent ou écrivent dans vos données métier lors de la soumission, de l'approbation, de l'annulation ou d'autres événements. Le moteur Community exécute les hooks livrés avec le dépôt de code qui opèrent sur des tables métier locales ; la vue **Events** en ligne, l'écriture de hooks par Agent et la synchronisation avec des systèmes externes nécessitent Pro.
- **Décisions humaines garanties** : un Agent peut créer, modifier et tester des validations, mais activer une validation, basculer vers une nouvelle version et approuver ou rejeter une demande restent toujours des actes humains.

Pour la structure d'un paquet de validation, les garanties de données et de permissions ainsi que les limites de la CLI, consultez [Référence développeur › Fichiers de paquet de validation](reference/files.md).

## Community et Pro

Le modèle d'application par défaut inclut les validations Community. L'édition Pro y ajoute le concepteur visuel, l'Agent en ligne et les fonctions avancées de collaboration. Les deux éditions partagent le même moteur et le même format de données : la montée en gamme se fait sans friction, en conservant toutes les validations et demandes existantes.

| Capacité | Community | Apport de Pro |
| --- | --- | --- |
| Conception | Agent local | Concepteur visuel, Agent en ligne |
| Tests | Contrôles et tests en local | Simulation, exécution des tests en ligne |
| Intervenants | Rôles, personnes, demandeur | Départements, supérieurs, champs du formulaire |
| Plusieurs valideurs | N'importe lequel, tous, dans l'ordre | Par ratio ou par nombre, fusion des doublons |
| Intervenant vacant | L'action échoue | Transmission à l'administrateur, approbation automatique |
| Traitement | Approuver, rejeter, renvoyer, commenter | Transférer, ajouter un signataire, relancer, déléguer |
| Données métier | Exécute les hooks livrés sur tables locales | Vue Events en ligne, Skills d'écriture de hooks, synchronisation externe |
| Restitution | Consultation en ligne | Impression, modèles Word, export CSV |
| Versions | Historique, bascule, suppression | Duplication, comparaison, import, export |
| Administration | Tout consulter, interrompre | Réaffecter, assigner, passation de tâches |
| Notifications | Modèles par défaut de l'application | Surcharges par flux et par nœud |

## Pour démarrer

1. **Décrivez votre besoin** : indiquez à l'Agent qui initie la demande, qui la valide et selon quelles conditions, puis laissez-le [créer la validation](quickstart.md).
2. **Affinez le flux** : poursuivez les [ajustements avec l'Agent](design-with-agent.md), ou intervenez directement dans le [concepteur](designer.md) Pro.
3. **Vérifiez et activez** : contrôlez le flux, les intervenants et les résultats des tests, puis [activez la validation](versions.md#activer-une-validation).
4. **Initiez et traitez les demandes** : demandeurs et intervenants travaillent dans le [centre de validation](center.md).

## Parcours de lecture selon votre rôle

| Rôle | Lectures recommandées |
| --- | --- |
| Découvrir les validations | [Démarrage rapide](quickstart.md) |
| Concepteurs de flux | [Concevoir avec un Agent](design-with-agent.md), [Concepteur de flux](designer.md), [Versions et mises en ligne](versions.md) |
| Administrateurs de validation | [Gestion des validations](manage.md), [Centre de validation](center.md), [FAQ](faq.md) |
| Mécanismes internes et dépannage | [Référence développeur › Fichiers de paquet de validation](reference/files.md), [FAQ](faq.md) |
| Développeurs d'applications et de plugins | [Référence développeur › Développement d'extensions](reference/extensions.md) |
