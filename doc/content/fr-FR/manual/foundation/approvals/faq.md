---
title: FAQ
description: Questions fréquentes des demandeurs, des intervenants et des administrateurs de validation, et démarches à suivre.
---

## Demandeurs et intervenants

### Une validation n'apparaît pas dans Start an approval

Le circuit de validation n'est pas encore activé, ou vous ne faites pas partie du périmètre autorisé à initier cette demande. Contactez un administrateur de validation.

### Un brouillon indique que la validation a été mise à jour

Le circuit utilise désormais une nouvelle version. Complétez les nouveaux champs demandés ; les anciennes données mentionnées dans le message ne seront pas soumises.

### Si un enregistrement métier lié change ensuite, les demandes passées changent-elles aussi ?

Non. Au moment de la soumission, la demande enregistre un instantané de l'enregistrement sélectionné, et c'est cet instantané que consultent les intervenants. Toute modification ultérieure de l'enregistrement métier n'altère pas les demandes déjà soumises.

### Pourquoi ne puis-je pas retirer une demande ?

Soit le circuit n'autorise pas le retrait, soit une personne a déjà traité la demande (un transfert ou l'ajout d'un signataire compte également). Survolez le bouton pour en connaître la raison. Pour le détail des règles, consultez [Retirer ou annuler une demande](center.md#retirer-ou-annuler-une-demande).

### Le bouton de relance (Remind) est indisponible

Les relances font partie de l'édition Pro. Une demande ne peut être relancée qu'une fois par heure, et jamais une fois qu'elle est terminée.

### Un message indique que la demande a été modifiée

Une autre personne a déjà traité la tâche avant vous. Actualisez la page et réessayez ; le commentaire que vous avez saisi est conservé.

### Pourquoi une autre personne a-t-elle traité une demande qui m'était assignée ?

Vous avez peut-être mis en place une délégation, ou un administrateur a réaffecté cette étape ou effectué une passation de vos tâches en attente. Le journal d'activité de la demande indique l'action exacte.

### Un modèle d'impression de l'entreprise n'apparaît pas

La demande n'est peut-être pas dans un statut autorisé par le modèle, ou vous ne faites pas partie des personnes autorisées à l'imprimer. Demandez à un administrateur de validation de vérifier les [paramètres d'impression](config.md#informations-générales) dans le concepteur.

## Administrateurs de validation

### Approvals n'apparaît pas dans System settings

Votre rôle doit disposer à la fois de l'accès à la page **Approvals** et d'au moins une permission de consultation. Voir [Permissions](manage.md#permissions).

### Le bouton New approval est absent en édition Community

En édition Community, un [Agent local](agent.md#configurer-les-validations-avec-un-agent-local) crée et modifie les validations dans le dépôt de l'application. Pour les concevoir directement dans l'interface, [installez Pro](quickstart.md#installer-pro-facultatif).

### Les départements et supérieurs n'apparaissent pas lors du choix des intervenants

Ces options apparaissent une fois le plugin départements activé, et le demandeur doit avoir un département principal. Les supérieurs directs nécessitent le plugin départements de l'édition Enterprise. En Community, un Agent local définit ces règles dans le paquet de validation ; avec Pro, vous pouvez aussi les choisir dans le concepteur. Voir [Règles d'affectation des intervenants](nodes.md#validation).

### Une table n'apparaît pas lors de l'importation de champs

Demandez à un développeur d'enregistrer la table et vérifiez que vous disposez bien d'un droit de lecture dessus. Les tables système telles que les utilisateurs et les fichiers ne peuvent pas être importées.

### Pourquoi ne puis-je pas modifier cette version ?

Elle a déjà reçu au moins une demande et est donc gelée, intervenants inclus. Cliquez sur **Copy as new version** dans l'en-tête et modifiez la copie (les éditions Community et Pro permettent toutes deux de dupliquer une version utilisée pour ajuster les intervenants) ; voir [États d'une version](config.md#gestion-des-versions). Modifier directement une version active non gelée requiert également la permission **Publish approval flows**.

### J'ai déployé ou importé une nouvelle version. Pourquoi les nouvelles demandes suivent-elles toujours l'ancienne ?

Lorsqu'une nouvelle version arrive dans un environnement, un utilisateur humain doit toujours l'activer explicitement. Trois actions remplissent chacune un rôle distinct :

- **Déployer le code / importer un paquet de validation** : crée uniquement une version candidate sans toucher à la version active. L'importation de paquet requiert Pro.
- **Use this version** : un administrateur bascule la version active ; les demandes soumises à partir de ce moment la suivent.
- **Activer la validation (Enable)** : autorise les utilisateurs à initier des demandes, mais ne change pas de version.

Vérifiez la version candidate puis cliquez sur **Use this version**. Voir [Basculer et revenir en arrière](config.md#gestion-des-versions).

### Comment vérifier quelles données métier une version lit ou écrit avant de l'activer ?

La boîte de confirmation Pro récapitule les accès aux données ajoutés ou supprimés. Si un élément est représenté par un astérisque, demandez à un développeur quelles données exactes il recouvre.

### Après une passation de tâches, l'ancienne personne reçoit encore de nouvelles validations

Une [passation de tâches](manage.md#passation-de-tâches) ne déplace que les tâches déjà créées. Mettez également à jour les rôles de la personne et, si un flux la nomme directement, [remplacez-la](config.md#conception-du-flux) dans le flux.

## Dépannage de configuration et de démarrage

### `config check` indique que `approvals` n'est pas une section connue

La section de configuration des validations n'est pas encore enregistrée (`config set` renvoie également `UNKNOWN_KEY`). Depuis la racine de l'application, relancez `pnpm nocobase plugin register approvals` (ou `pnpm nocobase plugin register approvals approvals-pro` pour Pro) afin d'enregistrer la section de configuration.

### Les modifications d'`approvals` dans `config.yml` n'ont aucun effet

Une variable d'environnement `APPROVALS_*` correspondante (telle que `APPROVALS_UI_PACKAGES` ou `APPROVALS_DIR`) est définie dans l'environnement et remplace entièrement la valeur de `config.yml`. Mettez à jour ou désactivez (unset) la variable d'environnement, puis redémarrez l'application.

### Le démarrage échoue avec `APPROVALS_… is set but empty`

La variable d'environnement est définie avec une chaîne vide. Les valeurs vides ne conservent ni `config.yml` ni les valeurs par défaut et empêchent l'application de démarrer. Désactivez (unset) la variable ou fournissez une valeur valide, puis redémarrez.

## Codes d'erreur courants

Le tableau ci-dessous recense les codes d'erreur d'exécution que vous pouvez rencontrer lors de l'utilisation quotidienne, de l'administration ou du déploiement. Pour les codes d'erreur liés à la rédaction des paquets de validation, aux types de hooks et à la compilation des pages de formulaire personnalisées, consultez [Développement › Codes d'erreur de développement et de compilation](../../../develop/app/approvals/cli.md#codes-derreur-de-développement-et-de-compilation).

| Code d'erreur | Signification et action |
| --- | --- |
| `NOT_INITIATOR` / `NOT_PARTICIPANT` / `APPROVAL_DISABLED` | Hors du périmètre d'initiation, non participant ou non autorisé à consulter la demande, ou validation désactivée |
| `ACTION_NOT_ALLOWED` / `WITHDRAW_NOT_ALLOWED` / `COMMENT_REQUIRED` / `FIELD_NOT_WRITABLE` | Action désactivée sur le nœud, règle de retrait interdisant le retrait, commentaire obligatoire manquant ou champ masqué/lecture seule soumis |
| `URGE_TOO_FREQUENT` / `DOCUMENT_CHANGED` / `APPROVAL_BUSY` | Déjà relancé au cours de la dernière heure (Pro), demande modifiée par quelqu'un d'autre (actualisez et réessayez) ou importation/changement de version en cours |
| `NO_ASSIGNEE` | Aucun intervenant trouvé alors que la politique en cas d'intervenant vacant échoue ; renseignez le rôle ou l'intervenant puis réessayez |
| `ENV_MISSING` / `ENV_UNUSED` | Une étape manque d'intervenants dans cet environnement (affectez-les avant d'activer) ou le fichier d'intervenants contient encore des entrées inutilisées |
| `VERSION_ACTIVE` / `VERSION_FROZEN` | La version active ne peut pas être modifiée directement par un Agent, et les versions déjà utilisées sont immuables ; dupliquez d'abord vers une nouvelle version |
| `HOOK_REJECTED` / `HOOK_FAILED` | La validation d'un événement a bloqué l'action, ou un événement synchrone / une fonction externe a échoué et annulé la transaction |
| `CODE_NOT_ALLOWED` / `CONFIRMATION_REQUIRED` / `PERMISSION_DENIED` | Permission « Edit approval code » ou autre permission requise manquante, ou commande à confirmer lancée par un Agent en ligne |
| `PARALLEL_INVALID` / `SUBFLOW_INVALID` / `NUMBERING_INVALID` | Moins de deux branches parallèles, cible de sous-flux ou correspondance de champs invalide, ou format de numéro de document invalide |
| `REFERENCE_NOT_FOUND` / `PEOPLE_NOT_PORTABLE` | Département ou rôle référencé introuvable dans cet environnement (bloque l'activation), ou `flow.json` nomme des identifiants d'utilisateur ou de département propres à un environnement (avertissement) |
| `KEY_EXISTS` | La clé de validation est déjà prise ; choisissez une autre clé |
