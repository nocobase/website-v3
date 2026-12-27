---
title: "Accessoires, consommables et composants"
description: "Gérez les accessoires, consommables et composants en quantité dans NocoITAM : enregistrez le stock et ses emplacements, distribuez-le aux collaborateurs ou aux sites, installez-le dans des équipements et recevez une alerte lorsqu’il passe sous son seuil minimal."
---

Les articles tels que les souris, cartouches de toner et barrettes mémoire ne sont pas suivis individuellement, mais gérés en quantité. Les trois types suivent des logiques distinctes :

| Type | Exemples | Sortie | Retour possible |
| --- | --- | --- | --- |
| **Accessories** | Souris, claviers, stations d’accueil, bras d’écran | **Issue** à un collaborateur ou un emplacement | Oui, **Return** le remet en stock |
| **Consumables** | Toner, papier, piles | **Consume**, en consignant qui l’a pris | Non, une fois utilisé il est consommé |
| **Components** | Barrettes mémoire, disques, cartes graphiques | **Install** dans un équipement | Oui, **Remove** le remet en stock |

Tout article dont vous devez suivre individuellement le numéro de série, la garantie et l’utilisateur doit être géré comme un [équipement](devices.md).

<span id="stock-and-locations"></span>
## Stock et emplacements

Une fiche de stock correspond aux articles d’un modèle donné sur un emplacement donné, par exemple « Logitech MX Master 3S au bureau de Shanghai ». Un même modèle conservé à deux endroits donne lieu à deux fiches. À la création, choisissez le modèle : le nom, la catégorie et le fabricant en sont repris ; choisissez ensuite l’emplacement et le responsable, puis saisissez la quantité et le **Minimum stock**. Si vous laissez le minimum vide, le **Default stock minimum** défini dans les [seuils de rappel](settings.md#reminder-thresholds) s’applique.

La fiche affiche trois quantités :

- **In stock** : la quantité encore disponible pour être distribuée, consommée ou installée.
- **Out** : la quantité distribuée ou installée et non encore récupérée, avec l’identité des détenteurs ; pour les consommables, le total consommé.
- **Stocked total** : le cumul de tout ce qui a jamais été entré en stock.

Les quantités n’évoluent que par des opérations, et chaque mouvement est consigné dans **Movements** :

- **Stock in** : ajoute manuellement une quantité, par exemple le stock déjà présent avant votre premier inventaire. Les articles achetés via un bon de commande sont ajoutés à une fiche existante ou à une nouvelle fiche lors de la [réception](purchases.md#receiving), et reliés au bon de commande ; l’onglet **Purchases** de la fiche récapitule ces bons de commande et leurs prix unitaires.
- **Adjust quantity** : corrige la quantité lorsqu’un comptage révèle un surplus, ou que des articles sont retrouvés, perdus, endommagés ou passés en perte. Choisissez un motif ; si vous choisissez « Other », une note est obligatoire. Une diminution ne peut pas dépasser la quantité en stock : récupérez d’abord ce qui est sorti.

Lorsque la quantité en stock passe sous le seuil minimal, « Accessories below minimum », « Consumables below minimum » ou « Components below minimum » apparaît dans **Needs attention** sur le [Poste de travail](workbench-and-reports.md#needs-attention). Le haut de la liste comptabilise également les fiches sous le minimum, celles en rupture de stock et la quantité sortie au cours du mois.

## Distribuer et reprendre

Sur une fiche de stock, sélectionnez **Issue** (accessoires) ou **Consume** (consommables), choisissez un collaborateur ou un emplacement, puis saisissez la quantité, qui ne peut pas dépasser la quantité en stock. Il est impossible de distribuer du matériel à un collaborateur sortant.

Pour reprendre des accessoires, ouvrez **Movements**, basculez sur **Out** et sélectionnez **Return** sur la ligne du détenteur : les articles retournent en stock. Lorsqu’un employé quitte l’entreprise, les accessoires qu’il détient figurent également dans **In their name** sur sa fiche collaborateur et peuvent être repris en même temps que ses équipements ; consultez [Départ et restitution](people.md#offboarding-and-handover).

## Installer dans des équipements

Les composants ne peuvent être installés que dans des équipements. Sur la fiche d’un composant, sélectionnez **Install**, puis choisissez l’équipement et la quantité ; l’onglet **Related assets** de la fiche de l’équipement liste les composants qui y sont installés.

Pour retirer un composant, retrouvez l’équipement dans **Out** sous **Movements** et sélectionnez **Remove** : le composant retourne en stock. Lorsqu’un équipement est mis au rebut, les composants qui y sont installés retournent automatiquement en stock dès que la mise au rebut est validée.
