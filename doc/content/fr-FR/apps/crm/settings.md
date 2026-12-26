---
title: "Paramètres métier"
description: "Les paramètres métier de NocoCRM pour les administrateurs : devise, fuseau horaire, langue de travail de l'IA, retour des leads dans le pool et délais des rappels et fiches inactives."
---

Les administrateurs définissent les règles métier globales de NocoCRM dans **System settings › Business settings**, réparties sur deux onglets : **Defaults** et **Time limits**. Le bouton en forme de roue dentée en haut à droite ouvre **System settings**.

<span id="defaults"></span>
## Paramètres par défaut

![L'onglet Defaults de Business settings](https://static-docs.nocobase.com/v3/apps/crm/settings.webp)

| Paramètre | Rôle |
| --- | --- |
| **Currency** | La devise par défaut des nouvelles opportunités. |
| **Business timezone** | Le fuseau horaire utilisé pour les échéances, les tâches en retard et la vérification quotidienne. |
| **AI working language** | La langue utilisée par les Agents lorsqu'ils travaillent de manière autonome, parmi les 12 langues prises en charge par l'interface. Consultez [Langue de travail de l'IA](agents.md#ai-working-language). |
| **Stalled leads return to the lead pool** | Effectue une vérification une fois par jour et renvoie les leads en stagnation dans le pool, en prévenant leur responsable la veille. Désactivé par défaut. Consultez [Le pool de leads](leads.md#the-lead-pool). |

La devise et le fuseau horaire initiaux suivent la langue par défaut du système : dollars américains et heure de l'Est américain (US Eastern Time) pour l'anglais.

<span id="time-limits"></span>
## Délais

| Paramètre | Valeur par défaut | Utilisation |
| --- | --- | --- |
| **Task reminder (minutes before)** | 30 | Rappels pour les tâches dotées d'une heure précise |
| **Opportunity close reminder (days before)** | 7 | **Closing soon** dans **Overview**, ainsi que la vérification quotidienne |
| **New lead uncontacted after (days)** | 2 | Nouveaux leads identifiés par la vérification quotidienne comme n'ayant pas été contactés à temps |
| **Lead and opportunity stall threshold (days)** | 7 | **Stalled leads** et **Stalled opportunities**, retour des leads dans le pool et vérification quotidienne |
| **Company inactivity threshold (days)** | 14 | **Quiet companies** dans **Overview** |
| **Nurture review after (days)** | 90 | Délai de réexamen d'un lead en maturation lorsque le client n'a indiqué aucune date |

Les [consignes métier](agents.md#business-guidance) intégrées s'appuient sur ces mêmes nombres de jours.

## Où trouver les autres paramètres

| Élément à configurer | Emplacement dans System settings |
| --- | --- |
| Champs supplémentaires sur les entreprises et les contacts | **Custom fields** ; consultez [Champs personnalisés](custom-fields.md) |
| Membres, rôles et permissions | **Users** et **Roles & permissions** ; consultez [Rôles et permissions](roles-and-permissions.md) |
| Services de modèles, skills, consignes métier et consommation | **AI** ; consultez [Gérer les Agents](agents.md) |
| Canaux de notification, modèles et journal d'envoi | **Notifications** ; consultez [Inbox](inbox.md#inbox) |
| Fournisseurs de messagerie et suivi de la synchronisation | **Mailboxes** ; consultez [Messagerie](mail.md) |
| Numéros WhatsApp | **WhatsApp** ; consultez [WhatsApp](whatsapp.md#connect-a-number) |
| Désactiver les validations ou débloquer une demande figée | **Approvals** ; consultez [Validations](approvals.md#who-can-approve) |
| Thème et style d'interface | **Appearance** |
