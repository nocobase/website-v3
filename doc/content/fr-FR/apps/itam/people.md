---
title: "Collaborateurs, arrivées et départs"
description: "Consultez les appareils, accessoires et licences au nom de chaque collaborateur dans NocoITAM, préparez l’équipement des nouveaux collaborateurs à partir des dotations d’arrivée, et récupérez les actifs puis transférez les dossiers lorsqu’un collaborateur quitte l’entreprise."
---

Les collaborateurs sont les personnes inscrites dans le registre des actifs, gérées dans **Reference data › People**. Ils ne disposent pas de compte NocoITAM ; seule l’équipe IT se connecte à l’application, et la fiche d’un membre de l’équipe IT est reliée à son compte via **Linked user account**.

Le champ **Status** d’un collaborateur évolue automatiquement selon les dates : **Joining** avant sa date d’embauche, **Left** une fois sa date de départ atteinte, et **Active** entre les deux. Son poste (**Position**) est choisi parmi les postes de son département, et les dotations d’arrivée sont associées par département et par poste.

## Ce qu’un collaborateur détient

L’onglet **In their name** sur la fiche d’un collaborateur recense tout ce qui est enregistré à son nom :

- **Devices** : les appareils qui lui sont attribués ou prêtés, ainsi que ceux qui lui sont réservés.
- **Accessories, consumables and components** : les accessoires qui lui ont été remis et les consommables qu’il a prélevés.
- **Entitlement seats** : les licences qui lui sont attribuées.

Chaque ligne peut être reprise directement, par exemple via **Return** pour un appareil ou **Reclaim** pour une licence. Cochez plusieurs lignes pour les reprendre en une seule fois avec **Take back** ; le statut et l’emplacement de retour des appareils ne sont saisis qu’une seule fois. Un appareil en cours de réparation ne peut être restitué qu’une fois la réparation terminée.

<span id="onboarding-kits-and-preparing-joiners"></span>
## Dotations d’arrivée et préparation des nouveaux collaborateurs

Une **dotation d’arrivée** définit la dotation standard qu’un nouveau collaborateur doit recevoir. Elle se configure dans l’onglet **Onboarding kits** de **Reference data › Departments** :

- Chaque département dispose d’une dotation par défaut (**Department default kit**). Un département qui n’en possède pas utilise celle de son département parent.
- Chaque poste d’un département peut utiliser la dotation par défaut du département, ou activer **Own kit**, qui duplique la dotation par défaut afin que vous puissiez l’adapter.
- Chaque élément d’une dotation précise un type d’actif, puis un modèle précis, une catégorie (n’importe quel modèle de cette catégorie) ou un produit logiciel, ainsi qu’une quantité.

Créez un collaborateur dans **Reference data › People** avec son département, son poste et une date d’embauche future : il devient alors un nouveau collaborateur. Il apparaît dans la colonne **Staff changes** du [Workbench](workbench-and-reports.md#workbench) jusqu’à ce qu’il soit entièrement équipé. Le responsable de son intégration (**Onboarding owner**) est le membre de l’équipe IT chargé de préparer son matériel — par défaut la personne qui a créé sa fiche. Les personnes dont la date d’embauche remonte à plus de 30 jours avant leur saisie sont enregistrées comme collaborateurs déjà en poste et ne font pas l’objet d’une préparation à partir d’une dotation d’arrivée.

En haut de l’onglet **In their name** d’un nouveau collaborateur figure la carte **Onboarding**, qui liste chaque élément de la dotation d’arrivée et affiche « N of M prepared » :

- **Sélectionné depuis le stock** : pour les appareils, ceux présents sur le site de travail du nouveau collaborateur avec la garantie la plus longue sont proposés en priorité ; pour les accessoires et consommables, le stock disposant d’une quantité suffisante ; pour les licences, celles qui comportent des postes disponibles. Une licence par appareil est attribuée à l’ordinateur du nouveau collaborateur. Si un appareil proposé ne vous convient pas, sélectionnez **Change**.
- **Élément par élément** : avant la prise de poste du nouveau collaborateur, sélectionnez **Reserve** pour lui réserver un appareil jusqu’à son premier jour ; après son arrivée, sélectionnez **Assign**. Pour les accessoires, sélectionnez **Issue**, et pour les licences, **Assign a seat**. Le bouton **Do all** exécute toutes les propositions dans l’ordre ; si l’une échoue, il poursuit avec les suivantes et indique la raison de l’échec.
- **Éléments non nécessaires** : lorsqu’un nouveau collaborateur apporte son propre écran ou n’a pas besoin d’un second ordinateur, sélectionnez **Mark as not needed** sur cet élément ; il ne compte alors plus dans l’avancement.

Lorsque le stock est insuffisant, la carte recherche d’abord d’autres sources : les bons de commande déjà passés susceptibles d’arriver avant la date d’embauche, ainsi que les appareils restitués par des collègues quittant l’entreprise avant cette date, en indiquant la date de disponibilité de chacun. Ce qui manque encore affiche « N missing » ainsi que la date limite de commande, calculée à partir de la date d’embauche moins le délai de préparation du poste d’un nouveau collaborateur et le délai d’approvisionnement (3 et 7 jours par défaut, configurables dans les [seuils de rappel](settings.md#reminder-thresholds)). Les éléments manquants s’achètent via un [bon de commande](purchases.md) classique, avec le motif New hire ainsi que le département et la date d’embauche du nouveau collaborateur ; s’ils n’ont pas été commandés avant la date limite, l’alerte « Joiner items past their last order day » apparaît dans **Needs attention**.

Les éléments de la carte sont sélectionnés par des règles qui ne tiennent compte que du stock, de l’emplacement et de la garantie. Le responsable de l’intégration peut cliquer sur **Choose** pour demander à l’IA de prendre également en compte le nombre de réparations, les plans de renouvellement et d’autres critères, tout en justifiant chaque choix ; voir [Suggestions d’intégration](onboarding-suggestions.md).

<span id="offboarding-and-handover"></span>
## Départs et passation de dossiers

Sur la fiche d’un collaborateur, sélectionnez **Mark as left** pour enregistrer la date du jour comme date de départ ; vous pouvez également saisir une date de départ à l’avance, auquel cas son statut passe à **Left** la nuit correspondante. Lorsqu’un collaborateur passe au statut **Left** :

- Le système enregistre les actifs à son nom à cet instant ainsi que les dossiers dont il est responsable, afin de constituer la liste de récupération.
- S’il dispose d’un compte NocoITAM, celui-ci est désactivé automatiquement et ses sessions sont fermées. Si la désactivation automatique est impossible (par exemple s’il s’agit du dernier administrateur ou de votre propre compte), l’onglet **In their name** vous invite à le désactiver manuellement dans **System settings › Users**. Si le départ est annulé, tout compte désactivé pour ce motif est réactivé.
- Cette nuit-là, le système notifie le responsable de chaque actif au nom du collaborateur sortant, afin que chacun traite la partie qui le concerne.

Les collaborateurs sortants apparaissent dans la colonne **Staff changes** du Workbench, et leur carte affiche « N of M settled ». Dans leur onglet **In their name** :

- **Récupération des actifs** : reprenez les appareils, accessoires et licences un par un, ou cochez-les et cliquez sur **Take back**. Les éléments déjà restitués, transférés, mis au rebut ou déclarés perdus affichent « Settled ».
- **Passation des dossiers** : lorsque le collaborateur sortant appartient à l’équipe IT, les appareils, fiches de stock et licences dont il est responsable, ses bons de commande, mises au rebut, réparations et tâches d’audit en cours, ainsi que les nouveaux collaborateurs dont il assure l’intégration doivent être transférés à un collègue actif. Sélectionnez **Hand over** pour choisir un nouveau responsable, ou cochez plusieurs éléments et sélectionnez **Hand over** pour les transférer ensemble.

Une fois tous les éléments réglés, le collaborateur sortant disparaît du Workbench. Les personnes ayant quitté l’entreprise ne peuvent plus recevoir d’actifs et n’apparaissent plus dans la liste des responsables sélectionnables.
