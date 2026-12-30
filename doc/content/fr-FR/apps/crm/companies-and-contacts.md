---
title: "Entreprises et contacts"
description: "Gérez les entreprises clientes et leurs interlocuteurs dans NocoCRM, et suivez les actualités que les Agents trouvent à leur sujet sur le web."
---

Une entreprise est une organisation avec laquelle vous travaillez, comme un client, un prospect ou un partenaire ; un contact est une personne avec laquelle vous échangez au sein de cette organisation. Une opportunité appartient à une entreprise, et ses contacts sont tous rattachés à cette entreprise.

Si les champs natifs ne suffisent pas, un administrateur peut ajouter des [champs personnalisés](custom-fields.md) aux entreprises et aux contacts.

## Entreprises

| Statut | Signification |
| --- | --- |
| **Prospect** | Intérêt pas encore confirmé. Statut par défaut d’une nouvelle entreprise. |
| **Qualified** | Mérite d’être poursuivie. Une entreprise créée par conversion d’un lead démarre à ce statut. |
| **Customer** | A déjà acheté. Attribué automatiquement lorsqu’une de ses opportunités est gagnée. |
| **Inactive** | Aucune activité commerciale en cours pour le moment. |
| **Churned** | Le client est parti, avec un **Churn reason**. |

Lorsque vous créez une entreprise, saisissez simplement son nom et le Form capture Agent complète le reste à partir du web ; consultez [Form capture](form-capture.md#new-company). Les onglets **Mail** et **WhatsApp** d’une entreprise regroupent également les échanges de ses contacts.

![La page d’une entreprise, avec sa présentation, sa chronologie et ses détails, dont la carte Signals](https://static-docs.nocobase.com/v3/apps/crm/company-detail.webp)

### Signaux sur les entreprises

La carte **Signals** d’une entreprise affiche les levées de fonds, recrutements, changements de direction, actualités majeures et risques récents que l’Agent [Company signals](company-signals.md) a repérés sur le web. Vous pouvez écarter ce qui n’est pas pertinent. Sous le nom de l’entreprise, cliquez sur **Check now** pour lancer une recherche immédiate, ou sur **Watch** pour l’ajouter au passage quotidien.

## Contacts

Les contacts n’ont pas de statut ; deux indicateurs permettent de les distinguer : **Employed** et **Primary contact**. La carte **Company** sur une fiche contact vous permet de modifier directement les informations de son entreprise.

![La liste des contacts](https://static-docs.nocobase.com/v3/apps/crm/contacts.webp)

Tant qu’un contact reste rattaché à des opportunités de son entreprise actuelle, vous ne pouvez pas changer son entreprise ; retirez d’abord le contact de ces opportunités.
