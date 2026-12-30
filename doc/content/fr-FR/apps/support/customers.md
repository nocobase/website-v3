---
title: "Entreprises et contacts"
description: "Gérez les entreprises clientes, leurs contacts et les services souscrits par chaque entreprise dans NocoSupport, et découvrez comment les contacts sont associés aux utilisateurs des canaux de messagerie."
---

NocoSupport est conçu pour les entreprises B2B : chaque ticket appartient à une entreprise et à l’un de ses contacts, et les échéances du ticket suivent les services souscrits par cette entreprise. Ouvrez **Customers** dans la barre latérale ; les onglets en haut de la page permettent de basculer entre **Companies** et **Contacts**.

## Entreprises

Une fiche entreprise regroupe les informations de base du client : nom complet, nom court, type (direct, partenaire, distributeur ou autre), secteur d’activité, pays ou région, ville et adresse, site web, LinkedIn, chiffre d’affaires annuel, effectif, description, propriétaire et logo.

- **Status** : **Active** ou **Inactive**. Les e-mails provenant d’une entreprise inactive ne créent pas directement de tickets ; ils sont laissés à l’appréciation d’un agent support, et ses contacts ne peuvent plus se connecter au portail.
- **Share tickets** : lorsqu’elle est activée, cette option permet aux contacts de l’entreprise de voir sur le [portail client](customer-portal.md) les tickets soumis par leurs collègues en plus des leurs.

Chaque ligne de la liste des entreprises affiche les tickets ouverts de l’entreprise, colorés selon le plus critique : en rouge si au moins un ticket est en dépassement de SLA, en ambre si au moins un ticket est à risque. Passez le curseur dessus pour voir le nombre de tickets en dépassement, à risque et urgents. La liste indique aussi le service actuel de l’entreprise, avec une mention lorsqu’il arrive bientôt à expiration ou a expiré.

La page de détail d’une entreprise comporte les onglets **Contacts**, **Services**, **Tickets**, **Tasks** et **Attachments**.

![Une page entreprise affichant la liste de ses tickets et ses informations détaillées](https://static-docs.nocobase.com/v3/apps/support/company.webp)

<span id="contacts"></span>
## Contacts

Les contacts sont les personnes d’une entreprise qui sollicitent votre aide : nom, entreprise, téléphone, e-mail, fonction, propriétaire et statut d’emploi actuel. Chaque entreprise peut désigner un contact principal (**Primary contact**), signalé par une étoile à côté de son nom.

Dans la liste des contacts et dans les contacts d’une entreprise, cliquez sur un numéro de téléphone ou une adresse e-mail pour le copier.

La section **Channels** de la fiche d’un contact liste ses identités sur chaque plateforme de messagerie. Lorsqu’une personne écrit dans un groupe pour la première fois, le système recherche un contact portant ce nom au sein de l’entreprise et crée un nouveau contact s’il n’en trouve aucun. Si une association est incorrecte, vous pouvez la dissocier (**Let go**), puis l’associer (**Match**) au bon contact.

Pour autoriser un contact à se connecter au [portail client](customer-portal.md), activez **Portal sign-in** sur sa fiche.

<span id="services-a-company-buys"></span>
## Services souscrits par une entreprise

Dans l’onglet **Services** de la fiche d’une entreprise, enregistrez les services qu’elle a souscrits : choisissez un service dans le [catalogue de services](services-and-sla.md) et renseignez **Start date** et **End date**.

Le statut d’un service évolue selon les dates : **Not started**, **Active**, **Expiring soon** (expire dans les 30 jours) et **Expired**. Deux services ne peuvent pas se chevaucher sur une même période.

Un nouveau ticket utilise le service actif de l’entreprise pour son SLA ; en l’absence de service actif, il applique le service par défaut. Un agent support peut également choisir un autre service pour un ticket donné.

Par défaut, les agents support peuvent consulter les services d’une entreprise, tandis que les superviseurs peuvent en ajouter, en modifier et en supprimer.

## Suppression

Les superviseurs peuvent supprimer des entreprises et des contacts ; les agents support peuvent uniquement les créer et les modifier. Pour une entreprise avec laquelle vous ne travaillez plus, vous pouvez passer son statut sur **Inactive** plutôt que de la supprimer : ses tickets et messages sont ainsi conservés.
