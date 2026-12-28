---
title: "Première fonctionnalité : le registre des équipements"
metaDescription: "Demandez à l'agent de construire le registre des équipements à partir du document de conception, testez-le dans l'application en cours d'exécution et demandez des ajustements."
deprecated: true
---

La première étape du document de conception est le registre des équipements. Les exigences étant déjà décrites dans le [document](https://github.com/nocobase/docs-examples-v3/blob/main/apps/itam-lite/docs/design.md), le prompt n'a qu'à y faire référence.

## 1. Formuler la demande

```prompt
Réalise l'étape 1 de docs/design.md : le registre des équipements. Seuls les administrateurs l'utilisent à cette étape ; les rôles et permissions viendront plus tard.
```

Ce que l'agent a construit :

| Partie | Contenu |
| --- | --- |
| Table | Une migration qui crée la table `devices`, avec un index unique sur le numéro d'inventaire |
| API | Liste, création, mise à jour et suppression sur `/api/devices`, chacune autorisée séparément et documentée dans Swagger à `/main/api/swagger` |
| Pages | **Devices** dans la barre latérale : liste, recherche et boîtes de dialogue de création et d'édition ; textes en anglais et en chinois |
| Paramètres système | Conformément aux règles de l'application, il a également activé les pages **Users** et **Permission management** |
| Tests | Tests d'API et tests de migration ; `pnpm typecheck` et `pnpm lint` réussissent |

## 2. Tester le résultat

Actualisez le navigateur, ouvrez **Devices** et enregistrez quelques équipements. Un numéro d'inventaire en double est signalé à côté du champ.

![Enregistrement d'un équipement](https://static-docs.nocobase.com/20261030-itam-lite-devices-new-device.webp)

Après quelques essais, vous relevez deux problèmes :

- Deux écrans ont été saisis avec le même numéro de série et tous deux ont été enregistrés.
- Avec davantage d'équipements, vous souhaitez n'afficher que ceux en stock, mais aucun filtre n'est disponible.

## 3. Demander des modifications

```prompt
Deux modifications sur le registre des équipements :
1. Les numéros de série doivent être uniques (ils peuvent rester vides). Liste d'abord les doublons existants pour moi ; ne les corrige pas automatiquement.
2. La liste doit pouvoir être filtrée par statut et par catégorie, et la recherche doit aussi porter sur les numéros de série.
```

L'agent commence par inspecter les données existantes et signale que `IT-2026-0002` et `IT-2026-0007` portent tous deux le numéro de série `CN0ABC123`. Modifiez l'un des deux dans le registre pour y saisir le véritable numéro de série de l'équipement, puis indiquez à l'agent de poursuivre.

L'agent ajoute une nouvelle migration qui pose un index unique sur le numéro de série (les migrations déjà exécutées ne sont pas modifiées). La migration s'interrompt et liste les équipements concernés si des doublons existent. Après la modification :

![Le message affiché en cas de numéro de série en double](https://static-docs.nocobase.com/20261030-itam-lite-devices-duplicate-serial.webp)

![Filtrage par statut](https://static-docs.nocobase.com/20261030-itam-lite-devices-filter-by-status.webp)

**Terminé lorsque** : vous pouvez créer, modifier et supprimer des équipements ; un numéro d'inventaire ou un numéro de série en double est signalé à côté de son champ ; la liste peut être filtrée par statut et par catégorie ; les données persistent après actualisation.
