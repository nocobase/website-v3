---
title: "À propos de NocoITAM"
description: "NocoITAM est une solution open source de gestion du parc informatique basée sur NocoBase 3. Elle gère les équipements, le stock et les licences logicielles de l’achat à la mise au rebut, et intègre des Agents qui aident l’équipe IT à examiner les achats, résoudre les écarts MDM et préparer les équipements des nouveaux collaborateurs."
---

<figure class="crm-banner itam-banner">
<div class="cb-text">
<img src="https://static-docs.nocobase.com/v3/apps/itam/nocoitam-logo.svg" alt="NocoITAM" width="152" height="22">
<p><span>Les agents s’en chargent.</span> <span>Votre parc IT <b>en ordre</b>.</span></p>
</div>
<img class="cb-art" src="https://static-docs.nocobase.com/v3/apps/itam/nocoitam-banner.svg" alt="" width="640" height="340">
</figure>

NocoITAM est une **solution open source de gestion du parc informatique** basée sur NocoBase 3. Elle rassemble les équipements, accessoires, consommables, composants et licences logicielles dans un seul registre des actifs, couvrant les achats, la réception, l’attribution, les prêts, les réparations, les audits et la mise au rebut, tout en conservant l’historique complet de chaque fiche.

## Comment les Agents et les humains se partagent le travail

| Les Agents | Votre équipe |
| --- | --- |
| Lorsqu’un bon de commande ou une mise au rebut est soumis pour validation, vérifient si le stock ou des équipements inutilisés peuvent répondre au besoin, comparent les prix passés et les demandes similaires, puis formulent une recommandation accompagnée d’un commentaire pré-rédigé | Valider ou refuser |
| Après la synchronisation nocturne d’Intune et de Jamf, transforment les équipements en écart avec le registre des actifs en plans d’action, puis les envoient au responsable de l’équipement ou aux gestionnaires d’actifs | Cocher les étapes à exécuter ou écarter le plan |
| Structurent les demandes d’achat, devis et bons de livraison collés ou téléversés pour préparer un bon de commande ou un formulaire de réception | Vérifier, puis enregistrer ou réceptionner |
| Sélectionnent des équipements en stock pour un nouveau collaborateur, en expliquant leurs choix | Réserver, attribuer ou en choisir un autre |
| Diagnostiquent les demandes de réparation et de mise au rebut, comparent réparation et remplacement à partir du devis du fournisseur, et lisent les rapports de réparation et certificats de recyclage | Décider de poursuivre la réparation ou de mettre au rebut, puis exécuter la mise au rebut |
| Renseignent les spécifications et informations de support depuis le web lorsque vous créez un modèle ou un produit logiciel | Vérifier et enregistrer |
| Répondent aux questions et proposent des modifications dans une conversation | Confirmer le plan sur sa carte |

Les suggestions des Agents en arrière-plan vous attendent dans [To decide](inbox.md#to-decide) ainsi que sur les fiches concernées, et rien ne change tant qu’un humain ne tranche pas. Ce que les Agents savent de votre entreprise provient des [consignes métier](agents.md#business-guidance) rédigées par votre administrateur.

## Ce que couvre NocoITAM

- **Registre des actifs** : les [équipements](devices.md), gérés un par un ; les [accessoires, consommables et composants](stock.md), gérés en quantité ; et les [logiciels et licences](entitlements.md), incluant licences perpétuelles et abonnements.
- **Opérations** : les [achats](purchases.md) avec validations, les [réparations](repairs.md), les [audits](audits.md) et les [mises au rebut](disposals.md).
- **Collaborateurs** : les actifs détenus par chaque employé, l’équipement des nouveaux collaborateurs et la récupération des actifs auprès des collaborateurs sortants ; consultez [Collaborateurs, arrivées et départs](people.md).
- **Poste de travail et rapports** : les risques qui requièrent votre attention, les tâches de l’équipe et dix rapports ; consultez [Poste de travail et rapports](workbench-and-reports.md).
- **Données de référence** : catégories, modèles, produits logiciels, fabricants, fournisseurs, emplacements, départements et collaborateurs ; consultez [Données de référence](master-data.md).
- **IA et Agents** : les [Agents](agents.md), [échanger avec Asset Steward](assistant.md), les Agents en arrière-plan [Approval assistant](approval-review.md), [Suivi des écarts MDM](mdm-follow-up.md) et [Suggestions d’intégration](onboarding-suggestions.md), ainsi que [AI organise](form-capture.md), qui extrait les documents dans des formulaires.
- **Plateformes de gestion d’appareils** : connectez Microsoft Intune et Jamf Pro et rapprochez leurs appareils du registre des actifs par numéro de série ; consultez [Connecter Intune et Jamf](device-sync.md).
- **Administration** : [rôles et permissions](roles-and-permissions.md), [paramètres métier](settings.md), [import et export](import-and-export.md) et [données de démonstration](demo-data.md).

Appuyez sur ⌘K (Ctrl+K sous Windows) sur n’importe quelle page pour rechercher dans toutes les fiches.

NocoITAM fonctionne sur votre propre serveur et utilise le modèle d’IA de votre choix. Comme il s’agit d’une application NocoBase, vous pouvez la faire évoluer comme n’importe quelle autre application NocoBase, dans [Studio](../../studio/index.md) ou avec un agent de code ; consultez [Vue d’ensemble du développement](development.md).

## Essayer en ligne

La [démo en ligne](https://solutions.nocobase.com/itam/) exécute NocoITAM avec des données de démonstration. Elle vous connecte automatiquement, les données sont en lecture seule et l’environnement est réinitialisé chaque jour.

Pour déployer votre propre instance NocoITAM, consultez [Démarrer](get-started.md).
