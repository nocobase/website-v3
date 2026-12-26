---
title: "Connecter Intune et Jamf"
description: "Connectez Microsoft Intune et Jamf Pro à NocoITAM pour synchroniser chaque nuit la liste des équipements, les associer au registre des actifs par numéro de série et traiter les écarts depuis la revue MDM."
---

NocoITAM peut se connecter aux plateformes de gestion des terminaux (MDM) : Microsoft Intune et Jamf Pro. Une fois la connexion établie, l’application lit chaque nuit la liste des équipements de la plateforme, associe chaque équipement au registre des actifs par son numéro de série et répertorie les écarts entre les deux sources. La synchronisation fonctionne en lecture seule : elle ne modifie ni le registre des actifs ni la plateforme MDM.

## Connecter une plateforme

Ouvrez **System settings › Business settings › MDM**, puis sous **MDM sync**, cliquez sur **Connect** à côté de la plateforme souhaitée.

| Plateforme | Préparation préalable sur la plateforme | Champs à renseigner |
| --- | --- | --- |
| Intune | Enregistrez une application dans Entra ID, accordez-lui la permission d’application Microsoft Graph `DeviceManagementManagedDevices.Read.All` avec le consentement administrateur, puis créez un secret client | **Directory (tenant) ID**, **Client ID**, **Client secret** |
| Jamf Pro | Dans Jamf Pro, sous « Settings › System › API roles and clients », créez un rôle doté uniquement des privilèges Read Computers et Read Mobile Devices, puis créez un client API associé à ce rôle (requiert Jamf Pro 10.49 ou ultérieur) | **Jamf Pro address**, **Client ID**, **Client secret** |

Le bouton **Test connection** s’authentifie et lit la première page d’équipements sans rien enregistrer ; en cas de succès, il indique le nombre d’équipements lus. Une fois les paramètres vérifiés, cliquez sur **Save**.

- Le secret client est stocké de manière chiffrée et n’est plus affiché par la suite ; lorsque vous modifiez la connexion, laissez ce champ vide pour conserver le secret enregistré. Le chiffrement nécessite la définition de `secrets.keys` dans le fichier `config.yml` du serveur ; sans cela, la page ne peut pas enregistrer de secrets.
- Une connexion peut également être définie sous `deviceSync.intune` et `deviceSync.jamf` dans `config.yml`, ou fournie via les variables d’environnement `INTUNE_TENANT_ID`, `INTUNE_CLIENT_ID`, `INTUNE_CLIENT_SECRET`, `JAMF_URL`, `JAMF_CLIENT_ID` et `JAMF_CLIENT_SECRET`. Le fichier de configuration prévaut alors, et la page passe en lecture seule.
- **Disconnect** supprime la connexion et le secret enregistrés. Les fiches d’équipements déjà synchronisées sont conservées, et la plateforme n’est plus synchronisée.

Consulter l’état de la synchronisation et cliquer sur **Sync now** nécessitent la permission d’accès aux paramètres métier, dont disposent par défaut les rôles IT Asset Manager et IT Support.

> [!NOTE]
> La connexion Intune a été vérifiée sur un tenant réel. La connexion Jamf Pro a été développée à partir de l’API publiée par Jamf et n’a pas encore été vérifiée en environnement réel.

Lorsque des [données de démonstration](demo-data.md) ont été chargées et qu’aucune plateforme réelle n’est connectée, Intune et Jamf apparaissent comme des connexions **Demo data** : **Sync now** rejoue alors les données de démonstration sans se connecter à une plateforme réelle. Cliquez sur **Connect** pour les remplacer par une connexion réelle.

## Synchronisation et rapprochement

La synchronisation s’exécute automatiquement chaque jour à 01 h 30, et vous pouvez également cliquer sur **Sync now** sur la page des paramètres MDM. Ses exécutions figurent aussi sous **Device sync** dans **System settings › Schedules**. **Latest sync** affiche le résultat et les compteurs : nombre d’équipements lus, ajoutés et associés, ainsi que le nombre d’équipements **No longer reported**.

| Résultat | Signification |
| --- | --- |
| **Succeeded** | Tous les équipements ont été lus |
| **Stopped part way** | Une erreur est survenue en cours de route ; lors de cette exécution, aucun équipement n’est compté comme n’étant plus remonté, afin qu’une coupure réseau ne fasse pas « disparaître » tout le parc |
| **Failed** | Par exemple, l’authentification a été refusée (vérifiez l’adresse, l’identifiant de tenant, l’identifiant client et le secret), une permission est manquante, ou la plateforme était injoignable (une nouvelle tentative aura lieu la nuit suivante) |

Règles de rapprochement :

- **Par numéro de série** : la casse ainsi que les espaces en début et fin de chaîne sont ignorés ; les numéros de série génériques tels que « To be filled by O.E.M. » ou composés uniquement de zéros ne sont pas rapprochés. Les équipements ne sont pas rapprochés par nom d’équipement ni par adresse MAC.
- Lorsqu’un seul équipement du registre des actifs porte ce numéro de série, l’association est automatique ; lorsque plusieurs le portent, la fiche est marquée **Serial on several devices** afin qu’un humain choisisse l’équipement correspondant.
- Une fois l’association établie, le lien suit l’identifiant de l’équipement sur la plateforme MDM : il reste donc valide même si le numéro de série change par la suite. Les associations effectuées manuellement, tout comme les équipements que vous dissociez via **Unlink**, sont conservés tels quels lors des synchronisations suivantes.
- L’utilisateur principal remonté par le MDM est rapproché d’une personne du registre des actifs par adresse e-mail, uniquement lorsqu’une seule personne possède cette adresse.
- Les équipements marqués comme personnels (BYOD) par le MDM sont exclus de l’ensemble des contrôles tant que l’option **Ignore personal devices** est activée.

Une fois une plateforme connectée, les informations MDM apparaissent aux endroits suivants :

- Le groupe **Management platform** sur la fiche d’équipement : le modèle, le système, l’utilisateur principal, la conformité, le chiffrement et la date de dernière synchronisation remontés par la plateforme, ainsi qu’un lien permettant d’ouvrir l’équipement dans la console Intune ou Jamf. Les écarts y sont signalés, accompagnés de boutons pour lancer directement un transfert, une attribution ou d’autres opérations.
- La liste des équipements : la colonne **Last sync**, le filtre **Sync status** (On a platform, Unmanaged, Silent) et le bouton **MDM review** assorti d’un compteur en haut de la liste.
- **Collaborateurs sortants** : les équipements toujours en ligne dont l’utilisateur principal est un collaborateur sortant apparaissent en tête de son onglet **In their name**, et sont également signalés sur la carte du collaborateur sortant dans le **Workbench**. Consultez [Collaborateurs](people.md).

<span id="mdm-review"></span>
## Revue MDM

La page **MDM review** recense les écarts entre le registre des actifs et le MDM. Ouvrez-la depuis **Assets › Devices › MDM review** dans le menu, ou en cliquant sur **View details** dans la colonne de revue MDM du **Workbench**. Sa consultation requiert la permission d’affichage des équipements.

| Onglet | Contenu | Traitement |
| --- | --- | --- |
| **Mismatched** | Équipements présents des deux côtés présentant un écart : **Silent** (un équipement en service ne s’est pas synchronisé depuis trop longtemps), **Other user** (l’utilisateur principal dans le MDM diffère de celui du registre des actifs), **Status differs** (hors service dans le registre des actifs, mais récemment en ligne dans le MDM) | Lancez l’opération de transfert, d’attribution, de remise en stock ou de déclaration de perte sur l’équipement ; ou choisissez **Ignore** dans le menu ⋮ pour conserver les informations du registre des actifs |
| **Only in MDM** | Équipements présents dans le MDM mais absents du registre des actifs | **Register**, **Link to a device** ou **Keep off the register** |
| **Only on the register** | Équipements en service dans le registre des actifs, appartenant à une catégorie gérée, qu’aucun MDM ne remonte | Enrôlez l’équipement dans le MDM, ou marquez-le **Not to be managed** en indiquant un motif |

- **Register** ouvre le formulaire de création d’équipement prérempli avec le modèle, l’emplacement de stockage et l’utilisateur issus du MDM, avec le numéro de série verrouillé ; dès l’enregistrement, l’équipement est immédiatement associé.
- Les éléments traités ne sont jamais perdus : les fiches **Ignored**, **Kept off the register**, **Not to be managed**, **Settled** (associées manuellement ou enregistrées au cours des 30 derniers jours) et **Long silent** sont listées sous chaque onglet, et **Restore** permet de remettre un élément en revue. Un écart ignoré réapparaît si les informations remontées par le MDM changent ; un équipement marqué comme non géré perd ce marquage dès qu’il apparaît dans le MDM.
- Les boutons disponibles sur chaque ligne dépendent de vos permissions sur les équipements : associer, dissocier, ignorer et marquer comme non géré nécessitent la permission de modification des équipements ; enregistrer et exclure du registre nécessitent la permission de création des équipements.

Les seuils utilisés par ces onglets pour détecter les écarts se configurent sous **Review rules** sur la page des paramètres MDM :

| Paramètre | Valeur par défaut | Effet |
| --- | --- | --- |
| **Days without contact before a device in use is silent** | 30 | Au-delà de ce nombre de jours, l’équipement est signalé comme **Silent** |
| **Days within which contact contradicts an off-duty status** | 7 | Un équipement en stock, en réparation ou mis au rebut ayant été en ligne au cours de ce délai est signalé comme **Status differs** |
| **Managed categories** | Laptop, Desktop, Mobile phone | Les équipements en service appartenant à ces catégories (et leurs sous-catégories) doivent apparaître dans le MDM |
| **Ignore personal devices** | Activé | Les équipements marqués comme personnels par le MDM sont exclus de la revue |

Les écarts de la revue MDM peuvent être transmis à [MDM difference follow-up](mdm-follow-up.md), qui les transforme en un plan d’action prêt à traiter.
