---
title: Connecter Google
description: Créez un client OAuth Google et autorisez-le, choisissez une propriété GA4 et un site Search Console, puis synchronisez les données passées et activez les mises à jour quotidiennes.
---

Une seule autorisation Google vaut pour GA4 et Search Console, et fournit les données de trafic, d’événements, de performances de recherche et de résultats. NocoReach ne fait que lire les données et ne modifie jamais vos réglages Google.

![Le panneau Google, avec le compte autorisé et les ressources sélectionnées](https://static-docs.nocobase.com/v3/apps/reach/en/google.webp)

## Autoriser

NocoReach utilise votre propre client OAuth Google, qu’un administrateur configure une seule fois :

1. Créez ou choisissez un projet dans [Google Cloud](https://console.cloud.google.com/).
2. Activez **Google Analytics Admin API**, **Google Analytics Data API** et **Google Search Console API**.
3. Créez un client OAuth de type « Application Web » et ajoutez l’adresse de rappel affichée par NocoReach à ses « URI de redirection autorisés ».
4. Sous « Audience », publiez l’application en production. Tant qu’elle est en test, l’autorisation expire tous les 7 jours.
5. Ouvrez Google dans **Paramètres › Sources de données**, saisissez l’ID client et le code secret, puis enregistrez.

Cliquez ensuite sur **Autoriser l’accès au compte Google**, connectez-vous avec un compte qui a accès à GA4 et à Search Console, et cochez les deux autorisations sur la page. Le code secret et l’autorisation sont stockés chiffrés.

## Choisir GA4 et Search Console

Choisissez la propriété GA4 et le site Search Console qui correspondent au site de ce projet. Si celui que vous cherchez n’est pas dans la liste, vérifiez dans Google les droits du compte autorisé.

Pour Search Console, choisissez si possible une propriété de domaine. Elle couvre tout le domaine, avec tous ses sous-domaines et protocoles.

Si vous passez à une autre propriété, les données précédentes sont conservées mais ne sont plus affichées ; elles réapparaissent lorsque vous revenez en arrière. Les tâches dont les résultats sont en cours de suivi peuvent alors afficher « Données insuffisantes ».

## Synchroniser

Pour la première synchronisation, choisissez **56 derniers jours**, afin de pouvoir comparer les 28 derniers jours aux 28 précédents, et cliquez sur **Synchroniser maintenant**. L’historique plus ancien des pages continue d’être lu en arrière-plan. Sélectionnez ensuite **Activer les mises à jour quotidiennes** : NocoReach synchronise chaque jour et relit les 7 derniers jours pour reprendre les données que Google a actualisées tardivement.

Les données de Search Console ont en général 2 à 3 jours de retard, et les deux derniers jours de GA4 peuvent encore changer.

Si Google refuse l’accès ou si l’autorisation expire, autorisez de nouveau dans le même panneau ; les données synchronisées ne sont pas touchées. Si le serveur a besoin d’un proxy pour joindre Google, consultez [Proxy et accès sortant](projects-network-schedules.md#proxy-and-outbound-access).
