---
title: "Suivi des écarts MDM"
description: "Après chaque synchronisation MDM, MDM difference follow-up transforme les écarts entre le registre des actifs et le MDM en un plan d’action que les responsables confirment et exécutent."
---

La [revue MDM](device-sync.md#mdm-review) recense les appareils sur lesquels le registre des actifs et le MDM divergent, et **MDM difference follow-up** prépare pour vous, appareil par appareil, la manière de traiter chaque écart. Les appareils dont l’utilisateur dans le MDM diffère de celui du registre sont acheminés vers le responsable de l’appareil ; les fiches présentes uniquement dans le MDM et absentes du registre, ainsi que les appareils sans responsable, sont adressés aux IT Asset Managers. Chaque élément est assorti d’une justification, et tout cas incertain est laissé à l’appréciation d’un humain. L’agent s’appuie sur le skill `device-sync` et respecte les [consignes métier](agents.md#business-guidance). Son modèle, ses skills et ses instructions se configurent sur sa page dans **Agents** ; voir [Modèles, skills et instructions](agents.md#models-skills-and-instructions).

**Quand il s’exécute** : après chaque synchronisation complète depuis le MDM (déclencheur **After an MDM sync**, qui couvre la synchronisation nocturne de 01h30 et le bouton **Sync now**) ; pour les interrupteurs, voir [Déclencheurs automatiques](agents.md#automatic-triggers). Il ne s’exécute pas si une synchronisation s’interrompt en cours de route. Vous pouvez également le lancer manuellement à tout moment : lorsqu’un onglet de la revue MDM ne dispose pas encore de carte de suivi, cliquez sur **MDM difference follow-up** à côté de la description de l’onglet ; lorsqu’une carte existe déjà, cliquez dessus sur **Run again**. Une exécution lancée manuellement ne traite que votre périmètre ; si vous êtes IT Asset Manager, elle retraite également la partie partagée pour l’ensemble des IT Asset Managers.

**Où apparaissent les résultats** : chacun des trois onglets de la revue MDM (**Mismatched**, **Only in MDM**, **Only on the register**) est traité séparément et réparti par personne :

- **Your devices** : les écarts sur les appareils dont vous êtes responsable.
- **For the asset managers** : les fiches présentes uniquement dans le MDM et les appareils sans responsable. Chaque IT Asset Manager reçoit son propre exemplaire.

![Un plan de suivi sur la revue MDM](https://static-docs.nocobase.com/v3/apps/itam/mdm-review-plan.webp)

Chaque plan constitue une entrée dans [To decide](inbox.md#to-decide) ; ouvrez-la pour afficher à côté l’onglet correspondant de la revue MDM. Dans la liste de la revue MDM, les lignes couvertes par un plan portent un symbole ✨. Survolez-le pour afficher « Asset Steward suggests: … » accompagné du motif, et l’action suggérée devient un bouton directement sur cette ligne.

Étapes d’un plan pouvant être exécutées directement :

| Écart | Étapes |
| --- | --- |
| Uniquement dans le MDM | Enregistrer un nouvel appareil et l’attribuer à l’utilisateur du MDM, localisé sur son site de travail ; l’associer à un appareil existant ; l’exclure du registre |
| Utilisateur différent | Transférer ou attribuer l’appareil à l’utilisateur du MDM |
| Statut différent | Corriger le statut, sans jamais passer l’appareil en perdu |
| Uniquement dans le registre | Marquer l’appareil comme non géré par MDM |
| Tout écart | Conserver ce qu’indique le registre et ignorer cet écart |

Tout élément nécessitant une vérification préalable, devant être traité dans le MDM (par exemple enrôler l’appareil sur la plateforme) ou ne pouvant recevoir d’emplacement de stockage parce que l’utilisateur n’a pas de site de travail renseigné est listé sous **For a person to handle**, avec le motif correspondant.

**Traiter un plan** :

1. Vérifiez chaque étape ; cliquez sur **Show details** pour consulter ses paramètres et décochez celles que vous ne souhaitez pas exécuter.
2. Cliquez sur **Carry out N steps** pour exécuter les étapes cochées en votre nom, avec vos permissions. Ou cliquez sur **Not now** pour mettre le plan de côté.
3. Traitez les éléments restants conformément aux indications de **For a person to handle**.

Vous pouvez également ignorer le plan et agir directement sur les lignes de la revue MDM. Dès qu’un élément disparaît de la liste, l’étape correspondante du plan passe à **Settled** et n’est plus exécutée ; lorsque tous les éléments sont réglés, le plan se clôt automatiquement en tant que **All settled**. Une étape décochée précédemment peut être recochée et exécutée depuis la même carte tant que l’appareil figure toujours dans la liste.

Un plan expire au bout d’un jour, et la synchronisation suivante remplace tout plan non encore traité par un nouveau. Le système ne mémorise pas quels écarts ont « déjà été vus » : chaque exécution analyse l’ensemble des écarts actuellement listés dans la revue MDM. Ceux qui ont déjà été corrigés ont disparu de la liste, et ceux qui avaient été mis de côté réapparaissent.

Les IT Asset Managers peuvent également consulter les suivis des autres responsables, repliés sous **Other owners’ follow-ups**. Ils ne peuvent que les consulter ; chaque responsable traite son propre périmètre.

MDM difference follow-up ne marque jamais un appareil comme perdu et ne modifie jamais rien sur la plateforme MDM.
