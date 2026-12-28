---
title: Valider le travail de l'agent
metaDescription: "En prenant comme exemple l'ajout d'une date souhaitée sur les demandes d'équipement, testez vous-même le résultat avec des données existantes et renvoyez-le à l'agent avec les étapes de reproduction et le résultat attendu en cas d'anomalie."
---

Ce chapitre ajoute une date souhaitée aux demandes d'équipement et illustre la validation du travail livré ainsi que le renvoi pour correction.

## 1. Formuler la demande

```prompt
Ajoute une date souhaitée facultative aux demandes d'équipement. Elle ne peut pas être antérieure à aujourd'hui et s'affiche dans la liste et dans la vue de détail. Les demandes déjà soumises restent vides.
```

## 2. Exécuter vous-même le scénario métier

Connectez-vous en tant qu'Alice et ouvrez **Device requests** :

![Les anciennes demandes affichent 1970 et les nouvelles affichent une heure en trop](https://static-docs.nocobase.com/20261030-itam-lite-accept-needed-by-wrong.webp)

Deux problèmes apparaissent :

- Les anciennes demandes soumises dans les chapitres Demandes d'équipement et approbation et Rôles et permissions n'ont pas de date souhaitée, mais affichent `Jan 1, 1970, 7:30 AM`.
- La nouvelle demande affiche `Nov 6, 2026, 8:00 AM`, avec une heure après la date.

Lors de la réception, utilisez des données existantes et parcourez le travail quotidien de chaque rôle. Une fois un scénario stabilisé, vous pouvez demander à l'agent de le transformer en test navigateur ; consultez [Tests et réception](../core/developing-apps/testing-and-acceptance.md#automated-verification-with-playwright).

## 3. Renvoyer pour correction

Renvoyez le travail dès qu'un critère d'acceptation n'est pas rempli, que des données existantes sont mal affichées ou mal traitées, ou que les permissions sont incorrectes. Fournissez les étapes de reproduction et le résultat attendu :

```prompt
La date souhaitée ne s'affiche pas correctement :
1. Dans Device requests avec le compte d'Alice, les anciennes demandes sans date affichent Jan 1, 1970, 7:30 AM ; elles doivent afficher « — ».
2. Une demande pour le 6 novembre affiche Nov 6, 2026, 8:00 AM ; elle doit afficher uniquement la date.
Corrige à la fois la liste et la vue de détail. Une fois corrigé, vérifie à nouveau en tant qu'Alice et joins des captures d'écran.
```

L'agent a ajouté une fonction de formatage qui n'affiche que la date — et « — » en l'absence de date — et a rendu le type nullable ; les nouveaux tests passent dans trois fuseaux horaires : UTC, Los Angeles et Shanghai. Vérifiez à nouveau :

![Les anciennes demandes affichent « — » et les nouvelles n'affichent que la date](https://static-docs.nocobase.com/20261030-itam-lite-accept-needed-by-fixed.webp)

Sélectionnez la date d'hier et soumettez le formulaire : `Choose today or a later date.` s'affiche à côté du champ de date. Connectez-vous en tant que Ben : la date souhaitée d'Alice apparaît bien dans la liste.

**Terminé lorsque** : la date souhaitée d'une nouvelle demande n'affiche que la date dans la liste et dans les détails, tandis que les anciennes demandes affichent « — » ; une date antérieure à aujourd'hui ne peut pas être soumise et est signalée à côté du champ ; Ben peut voir la date ; tous les tests passent.
