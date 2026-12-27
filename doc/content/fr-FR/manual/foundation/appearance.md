---
title: Apparence
metaDescription: Personnalisez votre application NocoBase en marque blanche (nom, logos, langue par défaut, thèmes et barre latérale) directement en ligne, ou demandez à votre agent de code des couleurs, mises en page et thèmes sur mesure.
---

**Apparence** vous permet de personnaliser votre application en marque blanche avec vos propres éléments de marque (nom de l'application, logos, favicon, filigrane et écran de connexion), de définir la langue par défaut ainsi que les thèmes clair et sombre à l'échelle du site, et d'ajuster le style et les points d'entrée de la barre latérale. Les ajustements courants s'appliquent immédiatement depuis **System settings**, sans redémarrage ; pour une charte graphique plus poussée (couleurs de marque, mises en page ou préréglages de thème personnalisés), confiez la modification directement à votre agent de code.

- **Accès administrateur** : **System settings › Appearance** (`/main/settings/appearance`)

## Éléments de marque et valeurs par défaut du site

![System settings › Appearance : 1 nom de l'application et langue par défaut, 2 logos, favicon et filigrane, 3 aperçu en direct](https://static-docs.nocobase.com/v3/manual/foundation/appearance-settings-v2.webp)

1. **Nom de l'application et langue par défaut** : le nom apparaît dans les onglets du navigateur, sur l'écran de connexion et dans l'en-tête de la barre latérale ; la langue par défaut définit la langue initiale des nouveaux visiteurs et des membres qui n'ont pas enregistré de préférence personnelle.
2. **Logos, favicon et filigrane** : téléversez au besoin des logos clair/sombre en versions déployée et repliée (les variantes non fournies utilisent automatiquement un repli) ; **la configuration d'un logo personnalisé masque automatiquement le panneau promotionnel NocoBase sur la page de connexion**. Vous pouvez également remplacer le favicon et le filigrane (jusqu'à 2 Mo sur le disque par défaut du [Stockage de fichiers](file-storage.md), ou via des chemins `public/` / URL HTTPS).
3. **Aperçu en direct** : prévisualisez les modes clair/sombre et la barre latérale déployée/repliée avant d'enregistrer, sans modification de code ni redémarrage. Plus bas, choisissez le schéma de couleurs par défaut (Light / Dark / System) et le préréglage de thème (les thèmes intégrés **Compact** et **Spacious**, ainsi que tout thème personnalisé ajouté par votre agent de code).

> [!NOTE] Les préférences personnelles restent prioritaires
> La modification des valeurs par défaut du site n'écrase jamais la langue, le schéma de couleurs ou le thème choisis par les membres dans **Personal settings › Preferences**.

## Style de barre latérale, emplacements et pied de page

- **Style de la barre latérale** : choisissez **Inset**, **Floating** ou **Flush** sur ordinateur (sur mobile, la navigation utilise toujours un tiroir).
- **Emplacement des accès** : placez **System settings** en bas à gauche de la barre latérale, dans la barre supérieure droite ou masquez-le (notez l'URL `/main/settings` avant de le masquer) ; choisissez d'ouvrir **Personal settings** en pleine page ou dans une fenêtre modale.
- **Pied de la barre latérale** : l'édition Community affiche le pied de page NocoBase par défaut ; les éditions **Professional et Enterprise** permettent de définir un titre, un sous-titre et un lien personnalisés.

Chaque surcharge en ligne propose un bouton **Reset to default** pour revenir en un clic à `config.yml` ou aux valeurs intégrées, et un avertissement s'affiche en cas d'édition concurrente. Les champs en lecture seule signalent des droits de consultation uniquement, un stockage de configuration en base désactivé, un verrouillage par variable d'environnement ou `config.locked`, ou encore une syntaxe abrégée dans `config.yml` (par exemple `logo: /logo.svg` sur une seule ligne).

## Demander à votre agent de code de personnaliser les couleurs, mises en page ou thèmes

Lorsque vous souhaitez **modifier la couleur principale de la marque, ajuster la typographie ou les rayons de bordure, remanier la mise en page par défaut ou ajouter un préréglage de thème personnalisé**, formulez directement votre demande à votre agent de code :

```prompt
Passe la couleur principale de la marque en vert forêt profond pour les modes clair et sombre, en veillant à conserver un contraste net sur les boutons et les éléments actifs de navigation.
```

```prompt
Ajoute un préréglage de thème personnalisé nommé « Warm Slate » avec des rayons de bordure plus arrondis et des palettes clair/sombre, afin que je puisse le sélectionner dans Appearance et dans les préférences personnelles.
```

## Documentation associée

- Organiser les menus et personnaliser la mise en page : [Pages et menus](pages-and-menus.md)
- Disque par défaut pour les fichiers de marque téléversés : [Stockage de fichiers](file-storage.md)
- Ordre de priorité et verrouillage de configuration : [Configuration](../operations/configuration.md)
- Référence développeur : [Développer › Thèmes et styles](../../core/developing-apps/themes-and-styles.md)
