---
title: "Achats"
description: "Créez des bons de commande dans NocoITAM et soumettez-les pour validation, puis réceptionnez ce qui arrive réellement après la commande. Les équipements, le stock et les licences sont enregistrés automatiquement à la réception."
---

Un bon de commande consigne ce qu’il faut acheter, pour quelle raison et pour quel département, et en assure le suivi de la validation jusqu’à la réception. Par défaut, la liste **Purchases** s’affiche en vue kanban avec une colonne par statut, et vous pouvez basculer vers la vue tableau.

![La vue kanban de la liste Purchases](https://static-docs.nocobase.com/v3/apps/itam/purchases.webp)

## Bons de commande

Dans la liste **Purchases**, sélectionnez **New purchase order**. Vous pouvez renseigner vous-même les champs sous **Fill in a form**, ou passer à **AI organise** pour coller une demande d’achat, un e-mail ou un devis, ou téléverser un document : l’IA structure ces éléments en bon de commande et associe chaque ligne à un modèle ou un produit logiciel du registre des actifs, puis vous vérifiez le tout avant d’enregistrer ; consultez [AI organise](form-capture.md).

| Partie | Contenu |
| --- | --- |
| **Basic information** | Responsable, motif (New hire, Batch replacement, Stock replenishment, Project, Fault replacement ou Other), description, département, date souhaitée, fournisseur et devise |
| **Purchase lines** | Chaque ligne correspond à un modèle ou un produit logiciel, avec sa quantité et son prix unitaire. Le type d’article découle de la catégorie du modèle : équipement, accessoire, consommable, composant ou licence (perpétuelle ou abonnement) |

Un modèle ou produit logiciel qui ne figure pas encore dans le registre des actifs doit d’abord être créé dans les [Données de référence](master-data.md) avant de pouvoir être ajouté comme ligne. Sur un brouillon, **Parse a document** ajoute des lignes à partir d’un devis, d’une facture ou d’un bon de livraison.

L’**Owner** est le membre de l’équipe IT chargé du suivi du bon de commande ; par défaut, il s’agit de son créateur. Seul le responsable peut le modifier, le soumettre et le retirer. Si le responsable est en congé ou a quitté l’entreprise, toute personne autorisée à modifier les bons de commande peut le transférer à un collègue tant que le bon reste ouvert.

<span id="approval"></span>
## Validation

Lorsque le bon de commande est prêt, sélectionnez **Submit for approval** et choisissez un valideur parmi les personnes habilitées ; enregistrer un brouillon ne requiert aucun valideur. Si d’autres personnes sont habilitées à valider, vous ne pouvez pas vous choisir vous-même. Les personnes autorisées à valider se définissent dans [Paramètres métier](settings.md#who-may-approve) (par défaut, l’IT Asset Manager).

Une fois le bon soumis :

- Le valideur est notifié dans l’[Inbox](inbox.md#inbox), le bon de commande apparaît dans la colonne **To approve** de son [Poste de travail](workbench-and-reports.md#workbench), et le filtre **Waiting for me** de la liste **Purchases** l’affiche également.
- L’[Approval assistant](approval-review.md) lance son examen : il vérifie si le stock ou des équipements inutilisés peuvent répondre au besoin, compare les prix passés et les demandes similaires, puis formule une recommandation accompagnée d’un commentaire pré-rédigé. Celle-ci apparaît dans [To decide](inbox.md#to-decide) du valideur ainsi que sur la fiche du bon de commande ; le valideur peut s’appuyer dessus ou trancher seul.
- Le valideur sélectionne **Approve** ou **Reject** sur la fiche du bon de commande. Un refus exige un commentaire. Le responsable est notifié de la décision.

Un bon de commande en attente de validation ne peut pas être modifié ; pour le changer, retirez-le d’abord avec **Withdraw** afin qu’il repasse en brouillon. Un bon de commande refusé peut être modifié puis renvoyé avec **Resubmit for approval**.

Une fois validé, le motif, la description, le département, la date souhaitée, le fournisseur, la devise et les lignes du bon de commande ne peuvent plus être modifiés, car la validation portait sur leur état à ce moment-là. En cas d’erreur, annulez le bon de commande et recréez une demande. Les bons de commande en attente de validation, validés ou commandés peuvent être annulés avec **Cancel order** par le demandeur ou le valideur ; un brouillon est simplement supprimé.

<span id="manage-approvals"></span>
### Gérer les validations

Les validations de bons de commande et de mises au rebut reposent sur le plugin Approvals. Dans **System settings › Approvals**, les administrateurs système peuvent :

- désactiver la validation des achats ou des mises au rebut sous **Flows**. Tant qu’un flux est désactivé, aucune nouvelle demande ne peut être soumise, tandis que les validations déjà en cours se poursuivent normalement ; réactivez le flux pour reprendre.
- consulter toutes les validations sous **Items** et interrompre une validation bloquée. Le bon de commande ou la mise au rebut repasse alors en brouillon.

Les actions de validation, de refus et de retrait s’effectuent uniquement depuis la fiche du bon de commande ou de la mise au rebut.

<span id="receiving"></span>
## Réception

Après avoir passé commande auprès du fournisseur, sélectionnez **Mark as ordered**, puis saisissez la date de commande et la date de livraison prévue. Si tout n’est pas arrivé à la date prévue, la carte du bon de commande affiche « Delivery N days overdue » et remonte en haut de la colonne **Purchasing** sur le Poste de travail.

Lorsque les marchandises arrivent, sélectionnez **Receive** dans **Purchase lines** et saisissez en une seule fois ce qui a réellement été livré, en laissant de côté ce qui manque encore :

| Type d’article | Ce qu’il faut saisir |
| --- | --- |
| **Devices** | Une ligne par équipement, avec son numéro de série. Vous pouvez coller toute une colonne de numéros de série depuis un tableur ou les scanner un par un avec un lecteur de code-barres. L’emplacement, le département propriétaire, la date de fin de garantie et le responsable se saisissent une seule fois par ligne de commande |
| **Accessories, consumables, components** | La quantité réceptionnée, en choisissant entre **An existing record** (une fiche de stock du même modèle) et **A new record** (en renseignant le nom, l’emplacement et le responsable) |
| **Entitlements** | Le nombre de licences réceptionnées, en choisissant entre **An existing entitlement** et **A new entitlement**. Une fiche existante conserve ses conditions ; pour une nouvelle fiche, renseignez le modèle de licence, la facturation, la date de renouvellement, etc. |

Lors de la réception, le système contrôle l’ensemble du formulaire : si une quantité dépasse le reste à livrer, si un même numéro de série figure en double ou existe déjà dans le registre des actifs, ou si un numéro de série manque pour une catégorie qui l’exige, rien dans le lot n’est réceptionné et les anomalies sont signalées. Une fois le contrôle réussi, les équipements sont enregistrés avec le statut « In stock », les quantités en stock et les licences augmentent, et l’ensemble est relié au bon de commande. Un bon de commande livré partiellement peut faire l’objet de plusieurs réceptions et passe au statut « Completed » dès la dernière livraison enregistrée.

Lorsque le fournisseur envoie un bon de livraison, vous pouvez sélectionner **Receive from delivery note** : collez le texte du bon de livraison ou téléversez un fichier Excel, CSV, Word ou un PDF contenant du texte. L’IA associe les articles aux lignes de commande, préremplit le formulaire et signale les livraisons incomplètes, les numéros de série qui ne concordent pas et les numéros de commande différents ; vous vérifiez, puis vous validez la réception. L’IA n’enregistre jamais d’elle-même. Son utilisation apparaît sur la page de capture de formulaires dans **Agents** ; consultez [Réceptionner depuis des bons de livraison](form-capture.md#receiving-from-delivery-notes).

L’onglet **Received records** d’un bon de commande liste l’ensemble des équipements, fiches de stock et licences réceptionnés dans le cadre de ce bon.
