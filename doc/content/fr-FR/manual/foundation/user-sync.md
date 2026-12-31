---
title: Synchronisation des utilisateurs
metaDescription: "Synchronisez les utilisateurs et les départements depuis LDAP / Active Directory : ajout d'une source, vérification des départements homonymes et des utilisateurs en double, aperçu avant écriture, historique, comptes existants, changement d'annuaire et problèmes courants."
---

La **synchronisation des utilisateurs** importe dans votre application les utilisateurs et les départements de LDAP / Active Directory. Les administrateurs peuvent ainsi préparer les comptes et les départements avant la première connexion des employés. Avant l'écriture, vous vérifiez les éléments un par un et consultez un aperçu ; aucune donnée n'est modifiée sans votre confirmation. Chaque synchronisation est lancée manuellement par un administrateur. Elle ne désactive et ne supprime aucun compte, et ne supprime aucun département.

- **Accès administrateur** : **System settings › User sync** (`/main/settings/user-sync/sources`)

![System settings › User sync : type, mode de connexion, périmètre et dernier résultat de chaque source (les captures montrent l'interface en chinois)](/assets/manual/foundation/user-sync-sources-zh.webp)

## Avant de commencer

1. Enregistrez le plugin de synchronisation des utilisateurs et le plugin LDAP dans le répertoire de l'application, puis redémarrez-la :

   ```bash
   pnpm nocobase plugin register user-sync auth-ldap
   ```

2. Préparez un compte de service capable de lire l'annuaire. Il doit voir tous les utilisateurs et toutes les unités organisationnelles (OU) à synchroniser, ainsi que leurs attributs. Un accès en lecture seule suffit.
3. Accordez à la personne concernée la permission **Manage user sync** dans [Rôles et permissions](roles-and-permissions.md). Elle permet de créer et d'associer des comptes et de modifier tous les départements : réservez-la aux administrateurs chargés des données d'organisation.

La synchronisation des départements nécessite aussi le plugin des départements, inclus dans le modèle par défaut. Sans lui, vous pouvez synchroniser uniquement les utilisateurs.

## Ajouter une source

Gérez les sources sur cette page. Elles sont enregistrées en base de données. Ajoutez les sources qui figuraient uniquement dans `config.yml`. Si une source a un historique, demandez d’abord à l’administrateur de la migrer avec son identifiant initial.

Une source correspond à un annuaire ou à une partie d'annuaire. Dans l'onglet **Sources**, cliquez sur **Add source**, saisissez un nom, choisissez le type **LDAP / Active Directory**, puis le mode de connexion :

| | Link existing authenticator (recommandé) | Standalone |
| --- | --- | --- |
| Paramètres de connexion | Ceux de la méthode de connexion LDAP définie dans [Authentification](authentication.md) | Saisis directement dans la source |
| Connexion LDAP après la synchronisation | Possible, le compte est déjà associé | Impossible, seuls les utilisateurs et les départements sont synchronisés |
| Nom et e-mail | Selon les options **Update the name at sign-in** et **Update the email at sign-in** de la méthode de connexion | Le nom est mis à jour, l'e-mail ne l'est pas |
| Ensembles de permissions des nouveaux comptes | Attribués selon la méthode de connexion | Permissions par défaut du système uniquement |

Une fois des données écrites, le mode de connexion, la méthode de connexion et l'attribut d'ID externe ne peuvent plus être changés.

La suppression de l’authentificateur interrompt la synchronisation. Recréez-le avec les mêmes nom, type et attribut d’identifiant externe. Seule la présence de comptes liés impose de confirmer un changement d’attribut.

### Associer une méthode de connexion existante

1. Ouvrez **System settings › Authentication**, cliquez sur **+** en haut à droite de la liste des méthodes de connexion et choisissez **LDAP / Active Directory**.
2. Renseignez le type d'annuaire, le serveur, la base de recherche des utilisateurs et le compte de service. Si le serveur utilise un certificat interne, indiquez aussi le certificat de l'autorité (CA).
3. Cliquez sur **Test connection**. Lorsque « The connection works. » s'affiche, cliquez sur **Add and turn on**.
4. Revenez au formulaire d'ajout de source et choisissez cette méthode de connexion. Le DN de base et le filtre des utilisateurs sont repris automatiquement.

![Ajout d'une source : après le choix du type LDAP et d'une méthode de connexion existante, le DN de base et le filtre des utilisateurs sont remplis](/assets/manual/foundation/user-sync-source-zh.webp)

Une méthode de connexion ne peut servir qu'à une seule source. Même désactivée, elle n'empêche pas la source associée de se synchroniser.

### Connexion indépendante

Ce mode convient à un annuaire que vous voulez seulement synchroniser, sans connexion LDAP. Renseignez le type d'annuaire, l'attribut d'ID externe, le serveur et le compte de service, puis cliquez sur **Test connection** pour les vérifier.

L'adresse du serveur doit utiliser `ldaps://`, ou `ldap://` chiffré par StartTLS. Si vous la modifiez plus tard, vous devrez saisir à nouveau le mot de passe.

### Périmètre et association des comptes

| Paramètre | Effet |
| --- | --- |
| **Base DN** | Seuls les utilisateurs et les départements situés sous cet emplacement sont lus. L'emplacement lui-même ne devient pas un département |
| **User filter** | Détermine quelles entrées comptent comme utilisateurs. Si vous écrivez votre propre filtre pour Active Directory, excluez vous-même les comptes d'ordinateur |
| **Link users by username**, **Link users by email** | Associe automatiquement un compte existant lorsque l'identifiant ou l'e-mail correspond et que le nom est identique. Si l'option est désactivée, un administrateur confirme chaque cas |
| **Create accounts for new users** | Si l'option est désactivée, les comptes existants sont associés et mis à jour, mais aucun n'est créé. Elle doit être activée lorsque les deux options précédentes sont désactivées |
| **Parent department** | Département sous lequel placer ceux de la source. S'il est vide, ils sont placés au premier niveau |
| **Create a department** | L’enregistrement crée le service sous le parent choisi. Si un service du même niveau porte déjà ce nom, choisissez-en un autre. |

Si vous avez plusieurs sources, définissez un département parent et activez **Create a department** pour chaque source supplémentaire avant sa première synchronisation. Par exemple, placez tous les départements d'une usine sous « Siège / Usine de Suzhou » : ils n'entreront pas en conflit avec les départements homonymes du siège.

![Choix du département parent « 总公司 » (Siège) pour l'usine de Suzhou et création du département « 苏州工厂 » (Usine de Suzhou) en dessous](/assets/manual/foundation/user-sync-scope-zh.webp)

## Lancer une synchronisation

Pour une nouvelle source, cliquez sur **Save and start sync**. Pour une source existante, choisissez **Start sync** dans le menu en fin de ligne. Si vous quittez la page avant de cliquer sur **Confirm and write**, la synchronisation est annulée et aucune donnée n'est modifiée.

Une source qui ne synchronise pas les départements n'a pas d'étape de vérification des départements ; il en va de même pour les utilisateurs. Une étape sans élément à vérifier est ignorée.

### Lire les données

L'annuaire est lu en entier, page par page. Si la connexion est interrompue, si l'accès est refusé ou si la limite de résultats du serveur est atteinte, la synchronisation s'arrête et indique la raison. Rien n'est écrit et aucune entrée n'est ajoutée à l'historique.

### Vérifier les départements

Lorsqu'un département de la source porte le même nom qu'un département existant du même niveau, choisissez l'action à appliquer :

![Vérification des départements : le département existant « 市场部 » (Marketing) est renommé « 市场部（原） » (Marketing, ancien) et celui de la source est synchronisé](/assets/manual/foundation/user-sync-review-departments-zh.webp)

| Action | Résultat | Synchronisation suivante |
| --- | --- | --- |
| **Rename existing** | Le département de la source est synchronisé. L'existant prend un nouveau nom et conserve ses membres et ses permissions | Ne repose pas la question |
| **Ignore this time** (par défaut) | Ce département et ceux qui en dépendent ne sont pas synchronisés. Leurs utilisateurs le sont, mais sans ce département | Repose la question |
| **Always ignore** | Identique | Ne repose pas la question. Peut être rétabli dans les paramètres de la source |

Les deux départements ne sont jamais fusionnés. Un département synchronisé par une autre source ne peut pas être renommé. Pour conserver les deux, définissez un département parent pour l'une des sources.

### Vérifier les utilisateurs

Lorsqu'un identifiant ou un e-mail correspond à un compte existant sans qu'il soit certain qu'il s'agit de la même personne, un administrateur décide :

![Vérification des utilisateurs : 张薇 et 张伟 ont le même identifiant mais des noms différents ; l'administrateur choisit d'associer, de créer ou d'ignorer](/assets/manual/foundation/user-sync-review-users-zh.webp)

- **Link to existing account** : il s'agit de la même personne. Elle est ensuite reconnue par son ID externe, même si son nom change.
- **Create account** : il s'agit de deux personnes. Un identifiant déjà pris est laissé vide, et un e-mail déjà pris est remplacé par une adresse provisoire qui ne peut pas recevoir de messages.
- **Ignore this time** (par défaut) : rien n'est écrit cette fois, et la question sera reposée.
- **Always ignore** : l'utilisateur est ignoré à chaque synchronisation. Vous pouvez le rétablir dans les paramètres de la source.

**Link in bulk** s'applique à tous les utilisateurs actuellement filtrés dont l'e-mail correspond, y compris ceux dont le nom diffère. Si plusieurs personnes partagent une même adresse, vérifiez-les d'abord une par une.

Les comptes d'administrateur système, les comptes de service et les comptes supprimés ne peuvent pas être associés.

### Prévisualiser les modifications

L'aperçu présente la structure des départements après la synchronisation et indique, pour chaque utilisateur, s'il sera créé, associé, mis à jour, ignoré ou seulement signalé. Cliquez sur **Back** pour corriger un choix. Lorsque tout est correct, cliquez sur **Confirm and write**.

![Aperçu des modifications : départements présentés selon la structure finale, avec les créations et les renommages signalés](/assets/manual/foundation/user-sync-preview-zh.webp)

Lors d'une première synchronisation, ou après un changement de compte de service, de DN de base ou de filtre, recherchez en particulier les mentions « Not found in the source » inattendues.

### Terminer

Vous pouvez quitter la page pendant l'écriture, qui se poursuit. La page finale résume les résultats et liste ce qui demande votre attention :

![Synchronisation terminée : 23 créations, 1 association et 1 élément ignoré, avec l'utilisateur ignoré](/assets/manual/foundation/user-sync-done-zh.webp)

- **Error** : non écrit. Corrigez le problème selon les indications, puis relancez la synchronisation. Ce qui a déjà été écrit n'est pas créé en double.
- **Ignore this time** : la prochaine synchronisation reposera la question.
- **Reminder** : la source et l'application ne concordent pas. Par exemple, un utilisateur est désactivé dans l'annuaire mais peut encore se connecter ici, ou il est introuvable dans la source (« Not found in the source »). La synchronisation n'y touche pas : un administrateur décide de désactiver, d'activer ou de supprimer l'élément.

**Terminé lorsque**: vous relancez la synchronisation et la page affiche « Everything is up to date ». Les éléments ignorés cette fois sont à nouveau proposés, et les rappels non traités restent listés.

## Consulter l'historique

Chaque synchronisation confirmée est conservée dans l'onglet **History**, que vous pouvez filtrer par source et par résultat. Cliquez sur l'heure pour voir le nombre d'éléments lus, les modifications des départements et le résultat pour chaque utilisateur.

![Détails de la synchronisation : résultat, opérateur, nombre d'éléments lus et modification de chaque département](/assets/manual/foundation/user-sync-record-zh.webp)

| Résultat | Signification |
| --- | --- |
| **Succeeded** | Aucune erreur. Les éléments ignorés et les rappels n'influent pas sur le résultat |
| **Partly succeeded** | Certains éléments n'ont pas été écrits, les autres l'ont été |
| **Failed** | L'écriture a été interrompue, ou tous les éléments à écrire ont échoué |

La suppression d'une source conserve les utilisateurs et les départements synchronisés ainsi que l'historique.

## Si des comptes ont déjà été créés manuellement

Si l'application contient déjà des comptes créés manuellement, synchronisez d'abord et n'ouvrez la connexion LDAP qu'ensuite. Dans l'ordre inverse, avec les réglages par défaut, les employés dont l'e-mail correspond à un compte existant ne parviennent pas à se connecter, et ceux dont l'e-mail diffère reçoivent un nouveau compte, qui ne sera pas fusionné automatiquement avec l'ancien par la suite.

### Synchroniser d'abord

1. Ajoutez la méthode de connexion LDAP dans **Authentication**. Elle est active dès son ajout : choisissez aussitôt **Turn off** dans son menu.
2. Ajoutez une source associée à cette méthode de connexion et lancez la synchronisation.
3. Dans **Review users**, confirmez un par un les comptes dont le nom diffère. Si un compte d'origine n'a pas d'identifiant et que son e-mail diffère de l'annuaire, ajoutez-lui d'abord un identifiant. Sinon, un nouveau compte sera créé.

### Ouvrir ensuite la connexion

1. Consultez les détails de la synchronisation et vérifiez que les comptes d'origine portent la mention « Linked ».
2. Revenez à **Authentication** et activez la méthode de connexion LDAP.
3. Connectez-vous avec le compte d'un employé déjà associé et vérifiez que vous accédez bien au compte d'origine.

## LDAP / Active Directory

Les départements proviennent des unités organisationnelles (OU) de l'annuaire, et le département principal d'un utilisateur est l'OU parente la plus proche. Les conteneurs tels que `Users`, fourni par Active Directory, ne sont pas des OU et ne deviennent pas des départements : les utilisateurs placés directement dedans n'ont pas de département. Les départements ajoutés manuellement sont conservés comme départements secondaires.

### Plusieurs méthodes de connexion

Si le siège et une usine ont chacun leur annuaire, ajoutez une méthode de connexion et une source pour chacun. Une fois associée à un même compte, une personne peut se connecter avec l'un ou l'autre annuaire. La source associée en premier met à jour le nom, l'e-mail et le département principal ; les départements de l'autre source sont secondaires. Synchronisez donc en premier l'annuaire qui doit faire référence.

Les parties hébergées par d'autres serveurs, comme les domaines enfants d'Active Directory, ne sont pas lues automatiquement. L'aperçu liste les emplacements non lus, et cette synchronisation ne signale personne comme « Not found in the source ». Si vous avez besoin de ces données, ajoutez une source pour le serveur concerné. Les domaines enfants et les renvois entre serveurs (referrals) n'ont pas encore été testés dans un environnement Windows AD réel : vérifiez soigneusement l'aperçu et le nombre d'éléments lus lors de la première synchronisation.

### Permissions du compte de service

En général, un annuaire ne renvoie pas d'erreur pour ce que le compte de service n'a pas le droit de voir : il le masque. La synchronisation paraît alors normale, mais des utilisateurs et des départements manquent. Ceux qui avaient déjà été synchronisés sont signalés comme « Not found in the source ».

Dans ce cas, comparez d'abord **Read**, dans les détails de la synchronisation, avec les nombres réels de l'annuaire, puis vérifiez que le compte de service peut lire les OU concernées. Ne désactivez des comptes ou ne supprimez des départements qu'après avoir confirmé les départs ou les suppressions.

### Noms issus de plusieurs sources

Si une même personne a des noms différents dans deux annuaires, activez **Update the name at sign-in** dans une seule méthode de connexion : celle associée à la source qui fait référence pour le nom. Si l'option est active dans les deux, le compte prend à chaque connexion le nom de l'annuaire utilisé.

## Changer d'annuaire ou d'attribut d'ID externe

Les utilisateurs et les départements sont reconnus par leur ID externe. S'il change, la même personne est considérée comme un nouvel utilisateur. Ne modifiez donc pas directement une source déjà synchronisée.

Si seule l'adresse du serveur a changé et que l'annuaire est le même, modifiez simplement l'adresse. Les correspondances ne sont pas affectées.

### Changer d'annuaire

1. Ajoutez une méthode de connexion et une source pour le nouvel annuaire et choisissez **Save only**. Ne remplacez pas l'ancienne adresse par celle du nouvel annuaire.
2. Vérifiez les comptes existants et ajoutez un identifiant à ceux qui n'en ont pas et utilisent une adresse e-mail provisoire.
3. Supprimez l'ancienne source. Les comptes, les départements et l'historique sont conservés. Tant que cette source existe, ses départements ne peuvent pas être renommés.
4. Synchronisez la nouvelle source. Les utilisateurs ayant le même identifiant ou le même e-mail, et le même nom, sont automatiquement associés à leur compte d'origine. Confirmez les autres dans **Review users**.
5. Les départements du nouvel annuaire sont créés séparément. En cas d'homonymie, choisissez **Rename existing**. Définissez les permissions et les responsables des nouveaux départements, puis supprimez les anciens en commençant par le niveau le plus bas.

Cette procédure n'a pas encore été testée de bout en bout. Déroulez-la d'abord dans un environnement de test et vérifiez que les comptes sont correctement associés avant de l'appliquer en production.

### Changer l'attribut d'ID externe

Si vous modifiez l'attribut d'ID externe de la méthode de connexion dans **Authentication** après l'écriture de données, les comptes associés risquent de ne plus pouvoir se connecter. La source associée affiche aussi « The external ID attribute was changed » et ne peut plus se synchroniser.

- **Modification par erreur** : rétablissez la valeur d'origine. La source fonctionne de nouveau immédiatement et les correspondances restent valables.
- **Modification nécessaire** : laissez la méthode de connexion d'origine inchangée et ajoutez-en une nouvelle avec le nouvel attribut. Suivez ensuite [Changer d'annuaire](#changer-dannuaire) pour ajouter la nouvelle source, supprimer l'ancienne et synchroniser. Une fois que les employés peuvent se connecter avec la nouvelle méthode, désactivez l'ancienne.

Une source qui n'a encore rien écrit peut être modifiée directement.

### Invalider une ancienne synchronisation

Si vous changez la méthode de connexion, le mode de connexion ou l'attribut d'ID externe d'une source alors qu'une synchronisation attend à l'étape de vérification ou d'aperçu, cette synchronisation devient invalide. En revanche, si vous rétablissez ensuite la valeur d'origine, elle peut encore se poursuivre et écrire les données lues avant le changement.

Si vous ne voulez plus de cette synchronisation, cliquez sur **Cancel sync**. Si elle est ouverte chez quelqu'un d'autre, choisissez à nouveau **Start sync** dans le menu de la source. Dès que la nouvelle démarre, l'ancienne indique qu'une nouvelle synchronisation a été lancée et qu'elle n'est plus valide ; elle ne peut plus rien écrire.

## Volumes et limites

- Une synchronisation lit au maximum **10 000 utilisateurs et 2 500 départements**. Au-delà, répartissez l'annuaire entre plusieurs sources avec des DN de base différents. Si seuls les utilisateurs dépassent la limite, vous pouvez aussi utiliser des filtres différents. Une méthode de connexion ne sert qu'à une seule source : chaque source doit donc avoir la sienne ou utiliser le mode Standalone.
- Une application n'écrit que depuis une source à la fois.
- Pendant l'écriture des départements, les autres personnes doivent attendre pour enregistrer un département, d'autant plus longtemps que les données sont nombreuses. Planifiez la première synchronisation et les changements importants en dehors des heures de pointe.
- Les synchronisations planifiées, la fusion d'un département de la source avec un département existant et l'annulation d'une synchronisation écrite ne sont pas prises en charge.
- Les ensembles de permissions liés aux groupes LDAP ne sont pas mis à jour par la synchronisation. Ils le sont toujours à la connexion de l'utilisateur.
- Seul Active Directory permet de savoir si un utilisateur est désactivé.

> [!NOTE] Première synchronisation juste après un import massif d'utilisateurs
> Avec PostgreSQL, si vous synchronisez juste après avoir importé de nombreux utilisateurs par un autre moyen, les statistiques de la base ne sont peut-être pas encore à jour. L'écriture des départements est alors plus lente, et les autres personnes attendent plus longtemps pour enregistrer un département ou sont invitées à réessayer plus tard. Attendez la mise à jour automatique des statistiques, ou demandez à l'administrateur de la base d'exécuter `ANALYZE` avant de synchroniser.

## Problèmes courants

| Symptôme | Solution |
| --- | --- |
| « No sync source available » s'affiche | Enregistrez un plugin qui fournit une source, comme le plugin LDAP, puis redémarrez l'application |
| Un point d'exclamation rouge précède le nom de la source et la synchronisation ne peut pas démarrer | Survolez l'icône ou appuyez dessus pour voir la raison, par exemple une méthode de connexion retirée ou un département parent supprimé |
| « The base DN does not exist, another server holds it, or the service account cannot see it. » | Vérifiez l'orthographe du DN de base et les permissions du compte de service |
| « The server limits how much it returns » | Demandez à l'administrateur de l'annuaire de relever la limite du compte de service, ou réduisez le périmètre |
| De nombreux employés en poste sont « Not found in the source » | Vérifiez d'abord les [permissions du compte de service](#permissions-du-compte-de-service), le DN de base et le filtre. Ne désactivez pas les comptes d'emblée |
| Une autre personne « started a new sync » | Une application ne garde que la dernière synchronisation non confirmée. Mettez-vous d'accord, puis recommencez |
| Des départements modifiés manuellement reprennent leur état après une synchronisation | La source fait foi pour le nom et le parent des départements synchronisés et pour le département principal des utilisateurs : modifiez-les dans l'annuaire. Pour tout déplacer, changez le département parent de la source |
| Un nouveau compte n'a pas d'identifiant | L'identifiant de l'annuaire est déjà pris ou ne respecte pas les règles, par exemple parce qu'il contient un trait d'union. Ajoutez-en un dans [Utilisateurs](users.md). La correspondance n'est pas affectée |
| L'enregistrement d'un département est long ou vous êtes invité à réessayer plus tard | Attendez la fin de l'écriture en cours. Après un import massif d'utilisateurs, consultez [Volumes et limites](#volumes-et-limites) |

## Documentation associée

- Gérer les comptes et désactiver les personnes parties : [Utilisateurs](users.md)
- Gérer les départements, les rattachements secondaires et les responsables : [Organisation](organization.md)
- Gérer les méthodes de connexion : [Authentification](authentication.md)
- Connecter un système RH ou un autre système : [Développer une source de synchronisation des utilisateurs](../../develop/plugins/extensions/user-sync-source.md)
