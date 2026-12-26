---
title: "AI organise et réception depuis les bons de livraison"
description: "Utilisez AI organise pour préremplir des bons de commande, modèles et autres formulaires à partir de texte collé ou de documents importés, et la réception depuis les bons de livraison pour lire un bon de livraison et compléter la réception ; vous vérifiez tout avant d’enregistrer."
---

L’IA de NocoITAM peut préremplir des formulaires pour vous : elle structure des documents tels que des demandes d’achat, devis et bons de livraison dans un formulaire, que vous vérifiez, ajustez et enregistrez. Elle n’enregistre jamais rien d’elle-même et ne crée jamais de données de référence. Ce travail est assuré par **Form capture**, l’un des agents de la [page Agents](agents.md#the-agents-page). Il nécessite un modèle disponible. Son modèle, ses skills et ses instructions se configurent sur sa page ; voir [Modèles, skills et instructions](agents.md#models-skills-and-instructions).

Vous pouvez coller le contenu, ou importer ou glisser-déposer des fichiers, plusieurs à la fois. L’IA lit le texte : les fichiers Excel, CSV, Word, PDF contenant du texte et texte brut sont pris en charge. Les photos, scans et anciens fichiers `.xls` et `.doc` ne contenant pas de texte lisible, collez plutôt leur contenu. Les fichiers importés sont conservés en pièces jointes sur la fiche pour laquelle ils ont été utilisés.

<span id="where-it-is-used"></span>
## Où il est utilisé

Sur la page de Form capture dans **Agents**, la section **Where it is used** liste les formulaires qu’il préremplit, classés par groupe. Chaque groupe dispose de son propre interrupteur, et tous sont activés par défaut :

| Groupe | Formulaires |
| --- | --- |
| **Purchasing** | Bons de commande et leurs lignes |
| **Receiving** | Réception à partir d’un bon de livraison |
| **Catalog** | Modèles, produits logiciels, fabricants, catégories et leurs champs |
| **Repairs** | Enregistrement d’une réparation, de son rapport et de son devis |
| **Disposals** | Enregistrement d’une mise au rebut et de son certificat |

![La page de Form capture, avec les groupes de formulaires sur la droite](https://static-docs.nocobase.com/v3/apps/itam/form-capture.webp)

Lorsqu’un groupe est désactivé, ses formulaires ne proposent plus l’assistance de l’IA et vous les remplissez vous-même. Désactiver Form capture sur sa carte désactive tous les groupes. Modifier ces interrupteurs nécessite la permission de modifier les paramètres métier.

<span id="ai-organise"></span>
## AI organise

Lorsqu’un modèle est disponible, les boîtes de dialogue ci-dessous s’ouvrent par défaut sur **AI organise** ; l’onglet **Fill in a form** juste à côté permet de basculer vers une saisie manuelle :

| Nouvelle fiche | Ce que vous fournissez | Ce que l’IA préremplit |
| --- | --- | --- |
| **Purchase order** | Une demande d’achat, un e-mail, un devis ou une facture | Le motif, le fournisseur, le département, les dates et notes, ainsi que le modèle ou produit logiciel, la quantité et le prix unitaire de chaque ligne |
| **Model**, **Software product** | Le fabricant et le modèle, par exemple « Dell OptiPlex 7010 SFF » | La catégorie, la référence, les spécifications, la durée de garantie en mois et les dates de sortie, fin de commercialisation et fin de support, entre autres |
| **Manufacturer** | Le nom du fabricant | Le site web, l’URL de support, le téléphone et l’adresse e-mail de support |
| **Category** | Le nom de la catégorie, éventuellement accompagné d’une phrase décrivant son usage | La catégorie parente, les règles, les valeurs par défaut et les champs étendus |

![AI organise lors de la création d’un bon de commande](https://static-docs.nocobase.com/v3/apps/itam/purchase-ai-organise.webp)

Une fois le formulaire prérempli, vérifiez son contenu :

- Les valeurs marquées **Check** sont celles dont l’IA n’était pas certaine ; la mention disparaît dès que vous les modifiez.
- Les modèles, produits logiciels, fournisseurs, départements et autres données de référence ne sont associés qu’à des fiches déjà présentes dans le registre : par référence modèle ou par nom strictement identique. Les lignes non appariées sont listées à côté du formulaire ; sélectionnez une fiche existante pour chacune, ou cliquez sur **New model** / **New software product** pour en créer une puis ajouter la ligne. Lorsque le fournisseur mentionné dans le texte ne figure pas dans la liste, une indication apparaît sous le champ et vous pouvez cliquer sur **New vendor**. L’IA ne force jamais un élément non apparié sur une fiche proche : par exemple, elle ne remplacera pas un M4 par le M3 présent dans le registre.
- Indiquez vos ajustements dans **Tell the AI what to change** puis cliquez sur **Adjust** : l’IA réorganise alors le document d’origine et le formulaire en cours.
- Rien n’est enregistré tant que vous ne validez pas l’enregistrement. Une fois sauvegardées, les valeurs renseignées par l’IA portent la mention **AI suggested** dans l’historique de la fiche.

Lorsque vous créez un modèle, un produit logiciel ou un fabricant, l’IA effectue d’abord une recherche sur le web et liste les pages consultées sous **Read from** ; elle ne renseigne que les dates explicitement indiquées sur ces pages. Lorsque le modèle utilisé ne peut pas effectuer de recherche web, aucune recherche n’est lancée et les informations proviennent des connaissances propres du modèle : vérifiez alors chaque valeur. Au-dessus du formulaire, les fiches portant la même référence ou le même nom susceptibles de constituer des doublons sont signalées. Si le fabricant cité dans le texte ne figure pas dans la liste, l’IA ne le crée pas ; vous pouvez cliquer sur **New manufacturer** à côté de l’indication.

Pour un modèle, un produit logiciel, un fabricant ou une catégorie déjà existant, cliquez sur **Refine** sur sa page : l’IA vérifie la fiche, la complète et la corrige. Les valeurs différentes de l’original portent la mention **Changed**, et le survol affiche la valeur d’origine. L’enregistrement met à jour la fiche.

Sur un bon de commande en brouillon ou refusé, le responsable ou le créateur peut cliquer sur **Parse a document** à côté des lignes et sélectionner un devis, une facture ou un fichier similaire ; les lignes extraites par l’IA s’ajoutent aux lignes en cours d’édition.

La méthode d’AI organise est définie dans le skill `form-capture`, et la recherche des modèles et produits logiciels dans le skill `product-lookup`. Vous pouvez modifier ces deux skills dans **System settings › AI › Skills** et choisir sur la page de Form capture les skills qu’il suit. Les réparations et les mises au rebut peuvent également lire des documents : le rapport de réparation ou la facture lors de la clôture d’une réparation, le devis lors de l’enregistrement d’un devis, et le certificat de recyclage ou de destruction des données lors de l’exécution d’une mise au rebut ; voir [Réparations](repairs.md) et [Mises au rebut](disposals.md).

<span id="receiving-from-delivery-notes"></span>
## Réception depuis les bons de livraison

Lorsqu’un bon de commande est commandé ou partiellement réceptionné, la carte de ses lignes propose **Receive from delivery note**. Choisissez le fichier du bon de livraison : la boîte de dialogue **Receive** s’ouvre et lance immédiatement la lecture. Vous pouvez également coller directement le contenu du bon de livraison dans la boîte de dialogue, ou glisser-déposer ou importer un fichier.

En regard des lignes du bon de commande, l’IA renseigne la quantité réceptionnée cette fois-ci, le numéro de série de chaque appareil et sa date de fin de garantie. Lorsque le bon de livraison précise la garantie (par exemple « 36 months’ warranty »), la date de fin est calculée à partir de la date de livraison ; dans le cas contraire, la date reste vide et le système la calcule à partir de la durée de garantie en mois du modèle. Chaque valeur préremplie par l’IA est accompagnée d’un symbole ✨ ; survolez-le pour voir de quel endroit du bon de livraison elle provient. Le symbole disparaît dès que vous modifiez la valeur.

Pendant la lecture, des règles contrôlent le résultat de l’IA et listent les anomalies sous **Delivery note checks** :

- Lorsqu’une référence modèle figurant sur le bon de livraison correspond à la référence modèle d’une ligne, c’est la référence modèle qui tranche, même si l’IA en avait jugé autrement.
- Lorsqu’une référence modèle appartient à une ligne mais que le libellé de l’article désigne manifestement autre chose, cette ligne est laissée vide afin que vous la vérifiiez.
- Les articles ne correspondant à aucune ligne du bon de commande, ainsi que les lignes de licences, sont uniquement signalés et ne sont jamais forcés dans la réception.
- Une indication apparaît lorsque le numéro de commande sur le bon de livraison diffère de ce bon de commande, lorsque la quantité livrée est inférieure au reste à livrer, ou lorsque le nombre de numéros de série ne correspond pas à la quantité.
- Une quantité supérieure au reste à livrer, des numéros de série en double dans cette livraison ou des numéros de série déjà présents dans le registre sont bloqués par les règles et ne peuvent pas être réceptionnés.

Une fois tout vérifié, cliquez sur **Receive N items** ; ce n’est qu’à ce moment que les données sont inscrites dans le registre des actifs. Fermer la boîte de dialogue abandonne cette lecture. L’entrée de réception dans l’historique indique sur quel bon de livraison elle s’appuie.

La manière dont l’IA lit les bons de livraison est définie dans le skill `delivery-matching`. Pour les administrateurs, la carte **Receiving from delivery notes** sur la page de Form capture dans **Agents** précise son périmètre et ses résultats :

| Action | Qui s’en charge |
| --- | --- |
| Lire le bon de livraison, le rapprocher des lignes de commande, préremplir le formulaire | Automatique |
| Réceptionner (inscrire dans le registre des actifs) | Un humain |
| Régler les écarts : lignes incomplètes, erronées ou non appariées | Un humain |

La section **Acceptance** comptabilise le nombre de lectures effectuées, celles qui ont été réceptionnées, abandonnées ou ont échoué, ainsi que le nombre de valeurs préremplies par l’IA conservées telles quelles, modifiées ou supprimées, et celles ajoutées par un humain. Les dernières lectures sont listées en dessous.
