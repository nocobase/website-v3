---
title: "Agents"
description: "La page Agents de NocoITAM : Asset Steward et les quatre agents qui travaillent en arrière-plan, quand ils s’exécutent, comment traiter leurs suggestions et comment configurer les modèles, skills, instructions et consignes métier."
---

NocoITAM dispose d’un agent avec lequel vous dialoguez, [Asset Steward](assistant.md), et de quatre agents qui travaillent en arrière-plan. Ils se limitent à formuler des suggestions ou à préremplir des formulaires ; la personne responsable décide toujours d’accepter ou d’enregistrer.

| Agent | Rôle | Où apparaissent les résultats |
| --- | --- | --- |
| [Asset Steward](assistant.md) | Répond aux questions sur le registre des actifs et transforme les changements dont vous avez besoin en un plan qui s’exécute dès que vous le confirmez. | Le panneau de conversation, le champ de saisie en bas des pages et la recherche globale |
| [Approval assistant](approval-review.md) | Lorsqu’un bon de commande ou une mise au rebut est soumis pour validation, analyse la demande pour le valideur, recommande une décision et rédige le brouillon du commentaire de décision. | La page **To decide** du valideur et la section **Waiting on you** sur la fiche de la demande |
| [MDM difference follow-up](mdm-follow-up.md) | Après chaque synchronisation MDM, transforme les écarts de la revue MDM en un plan d’action pour les traiter. | La page **To decide** des responsables d’appareils et des IT Asset Managers, ainsi que la page **MDM review** |
| [Onboarding suggestions](onboarding-suggestions.md) | Choisit dans le stock les appareils, accessoires et licences pour un nouveau collaborateur et explique chaque choix. | La carte **Onboarding** du nouveau collaborateur |
| [Form capture](form-capture.md) | Transforme un devis, un bon de livraison, une facture, une fiche produit ou un rapport de réparation collé ou importé en formulaire d’achat, de réception, de modèle, de réparation ou de mise au rebut. | Le formulaire en cours de saisie |

Au-delà de ces agents, l’IA vous assiste également directement sur certaines pages, par exemple pour le diagnostic de réparation ; voir [L’IA sur les pages](assistant.md#ai-on-the-pages).

<span id="the-agents-page"></span>
## La page Agents

Ouvrez **Agents** dans le menu. Asset Steward figure sous **Ask** et les quatre autres agents sous **Works in the background**, chacun sous forme de carte.

![La page Agents, avec une carte pour Asset Steward et pour chaque agent d’arrière-plan](https://static-docs.nocobase.com/v3/apps/itam/agents.webp)

Chaque carte affiche l’interrupteur de l’agent et son état : **On**, **Manual only** lorsque l’agent est activé mais que tous ses déclencheurs automatiques sont désactivés, ou **Off**. La carte d’un agent d’arrière-plan indique également le nombre d’exécutions sur les 30 derniers jours et la date de sa dernière exécution, accompagnés du taux d’acceptation pour les agents dont les suggestions attendent une décision ; la carte de Form capture affiche plutôt les formulaires dans lesquels il est utilisé. Cliquez sur une carte pour ouvrir la page dédiée de l’agent, où vous le configurez et consultez l’historique de ses exécutions.

Tant qu’aucun modèle n’est configuré, une bannière **No AI model is set up yet** apparaît en haut de la page, avec le bouton **Set up model services** pour les administrateurs.

Activer ou désactiver des agents et modifier leur configuration requiert la permission de modifier les paramètres métier, accordée par défaut aux rôles IT Asset Manager et IT Support. Les autres utilisateurs voient le modèle et les skills de chaque agent d’arrière-plan, sans pouvoir les modifier.

<span id="automatic-triggers"></span>
## Déclencheurs automatiques

Sur la page de l’Approval assistant ou de MDM difference follow-up, la section **Runs automatically** liste les déclencheurs, chacun doté de son propre interrupteur et tous activés par défaut. L’interrupteur sur la carte active ou désactive l’ensemble de l’agent.

| Agent | Déclencheur | Quand il se déclenche |
| --- | --- | --- |
| Approval assistant | **Sent for approval** | Lorsqu’un bon de commande ou une mise au rebut est envoyé à son valideur |
| MDM difference follow-up | **After an MDM sync** | Après la synchronisation nocturne de 01h30, et après un clic sur **Sync now** dans les paramètres MDM |

Quel que soit l’état des interrupteurs, vous pouvez lancer ces deux agents manuellement à tout moment : un valideur clique sur **Review** ou **Review again** sur la page de la demande ; sur la revue MDM, cliquez sur **MDM difference follow-up**, ou sur **Run again** sur une carte de suivi existante.

Les deux autres agents ne disposent pas de déclencheur automatique :

- Onboarding suggestions s’exécute uniquement lorsque le responsable de l’intégration clique sur **Choose** ; voir [Suggestions d’intégration](onboarding-suggestions.md).
- La page de Form capture liste **Where it is used** : **Purchasing**, **Receiving**, **Catalog**, **Repairs** et **Disposals**, chacun doté de son propre interrupteur ; voir [Saisie de formulaires](form-capture.md#where-it-is-used).

Une exécution non terminée au bout de 10 minutes est considérée comme échouée.

<span id="handle-suggestions"></span>
## Traiter les suggestions

Les suggestions de l’Approval assistant et de MDM difference follow-up vous attendent sous forme de cartes. La page [To decide](inbox.md#to-decide) du menu regroupe celles qui attendent votre décision. La même carte apparaît également sur la fiche concernée : sous **Waiting on you** sous le titre de la demande pour l’Approval assistant, et sur l’onglet correspondant de la revue MDM pour MDM difference follow-up.

| Agent | Actions possibles |
| --- | --- |
| Approval assistant | Modifier le brouillon du commentaire de décision puis cliquer sur **Approve** ou **Reject** ; cliquer sur **Dismiss** pour écarter cette suggestion et trancher vous-même ; ou cliquer sur **Revise**, préciser ce que vous souhaitez ajuster et lui demander de refaire sa suggestion. Voir [Approval assistant](approval-review.md). |
| MDM difference follow-up | Cocher les étapes à exécuter puis cliquer sur **Carry out** ; choisir **Not now** pour mettre le plan de côté ; et traiter manuellement les éléments restants listés dans le plan. Voir [Suivi des écarts MDM](mdm-follow-up.md). |

Rien ne change dans le registre des actifs tant que vous n’avez pas décidé. Les modifications que vous acceptez sont effectuées en votre nom, avec vos permissions. Une suggestion que personne n’a encore traitée est remplacée par une nouvelle suggestion sur la même fiche. Si la demande a déjà été tranchée ou retirée ailleurs, la suggestion est marquée **Handled elsewhere**.

<span id="models-skills-and-instructions"></span>
## Modèles, skills et instructions

### Services de modèles

Ajoutez des services de modèles et renseignez leurs clés dans **System settings › AI › Model services**, par exemple DeepSeek, OpenAI, Claude, Gemini ou Qwen.

Les services de modèles peuvent également être définis sous `ai.llmServices` dans le fichier `config.yml` du serveur. Au démarrage de l’application, si la page **Model services** ne comporte pas de service du même nom, il est créé une fois à partir de cette configuration ; par la suite, seule la page **Model services** fait foi et les modifications ultérieures dans `config.yml` restent sans effet. Les clés sont stockées chiffrées, ce qui nécessite que `secrets.keys` soit défini dans `config.yml`.

### Asset Steward

Cliquez sur **Asset Steward** sur la page **Agents**, effectuez vos réglages sur la carte **Settings** puis cliquez sur **Save** :

| Paramètre | Rôle |
| --- | --- |
| **Available models** | Les modèles avec lesquels les conversations peuvent répondre, sélectionnés parmi les services de modèles activés. Choisissez-en au moins un. |
| **Default model** | Le modèle utilisé au démarrage d’une nouvelle conversation ; les utilisateurs peuvent en changer en cours de conversation. **Automatic** utilise le premier modèle disponible. |
| **Ask box at the bottom of pages** | Affiche le champ de saisie en bas des pages pour tout le monde. Lorsqu’il est désactivé, ouvrez Asset Steward via le bouton de conversation en haut à droite. |

Par défaut, seuls les administrateurs système peuvent modifier les modèles disponibles et le modèle par défaut.

L’interrupteur situé à côté du nom d’Asset Steward le désactive pour tout le monde : le champ de saisie, le bouton de conversation en haut à droite et les raccourcis IA sur les pages sont masqués, et toute nouvelle conversation est refusée.

### Agents d’arrière-plan

La page de chaque agent d’arrière-plan comporte une carte **Settings**. Les changements prennent effet dès que vous cliquez sur **Save** :

- **Model** : **Default** utilise le modèle de conversation par défaut du système, affiché entre parenthèses ; vous pouvez aussi choisir un autre modèle réservé à cet agent.
- **Skill** : les skills de la bibliothèque de skills suivis lors de chaque exécution, après les instructions. Les skills propres à l’agent sont sélectionnés par défaut ; si aucun n’est sélectionné, il suit uniquement les instructions.
- **Instructions** : les directives de départ de chaque exécution. Vous pouvez les réécrire.

Le bouton **Restore the default** rétablit les skills ou instructions d’origine.

![La page de l’Approval assistant](https://static-docs.nocobase.com/v3/apps/itam/approval-assistant.webp)

### Recherche web

La recherche web s’appuie sur la recherche intégrée du modèle, via la clé du service de modèle. Elle fonctionne avec les services de modèles DeepSeek, OpenAI, Claude, Gemini et Qwen utilisant l’adresse officielle du fournisseur ; un modèle auto-hébergé ne peut pas effectuer de recherche web.

Avec un tel modèle, **AI organise** recherche d’abord les informations sur le web lorsque vous créez un modèle, un produit logiciel ou un fabricant, et Asset Steward peut effectuer des recherches en ligne et citer les pages consultées. Sans cela, ces fonctions répondent uniquement à partir des connaissances propres du modèle, et Asset Steward vous en informe.

### Skills

Un skill est une méthode rédigée en Markdown qu’un agent suit. NocoITAM est livré avec les skills suivants :

| Skill | Utilisé par |
| --- | --- |
| `approval-review` | Approval assistant |
| `device-sync` | MDM difference follow-up ; Asset Steward l’utilise également pour expliquer les écarts MDM |
| `form-capture` | Form capture : nouveaux bons de commande, fabricants et catégories, et **Parse a document** sur les bons de commande en brouillon |
| `product-lookup` | Form capture : création ou affinement de modèles et de produits logiciels |
| `delivery-matching` | Form capture : réception depuis les bons de livraison |
| `onboarding` | Asset Steward lors de la préparation de l’équipement d’un nouveau collaborateur |
| `offboarding` | Asset Steward lors de la récupération des actifs d’un collaborateur sortant |

Onboarding suggestions intègre sa méthode dans ses instructions et ne possède pas de skill propre. Chaque formulaire ne lit que le skill de Form capture qui lui est destiné.

Consultez et modifiez les skills dans **System settings › AI › Skills**. Chaque enregistrement crée une nouvelle version, et les agents utilisent toujours la plus récente. Lors d’une mise à niveau de NocoITAM, les skills intégrés qui n’ont pas été modifiés sont mis à jour vers la nouvelle version ; ceux qui ont été modifiés conservent vos changements.

<span id="ai-working-language"></span>
### Langue de travail de l’IA

Les contenus générés en arrière-plan (diagnostics de réparation, diagnostics de mise au rebut, **AI organise**, suggestions de l’Approval assistant et MDM difference follow-up) sont rédigés dans la **AI working language** configurée dans l’[onglet General](settings.md#general). Asset Steward répond dans la langue dans laquelle vous lui posez la question.

<span id="business-guidance"></span>
## Consignes métier

Les consignes métier (**Business guidance**) décrivent les règles de votre entreprise : son profil, la dotation standard, les budgets, les cycles de renouvellement et ce qui requiert une validation. Asset Steward les lit à chaque conversation, et les agents d’arrière-plan s’y conforment également.

![La page Business guidance](https://static-docs.nocobase.com/v3/apps/itam/guidance.webp)

Ouvrez **System settings › AI › Business guidance** et cliquez sur **Edit** ; le lien **Business guidance** en haut à droite de la page **Agents** y mène également. Rédigez-les en Markdown. Une fois enregistrées, elles s’appliquent dès la conversation suivante et la prochaine exécution. Laissez le champ vide pour n’en définir aucune.

Une nouvelle installation inclut un exemple, rédigé dans la langue par défaut du système et structuré autour des sections ci-dessous. Adaptez-le aux règles de votre entreprise :

- **Onboarding** : puiser dans le stock avant d’acheter, réserver avant la date d’embauche et attribuer le premier jour. La dotation standard elle-même est définie dans **Onboarding kits** sous **Reference data › Departments**.
- **Replace or repair** : faire jouer la garantie constructeur tant qu’elle court ; privilégier le remplacement des ordinateurs portables et fixes à partir de 4 ans, ou lorsqu’ils nécessitent des réparations fréquentes hors garantie ; suggérer une mise au rebut lorsqu’un devis de réparation dépasse la moitié de la valeur nette comptable.
- **Purchasing and approval** : les bons de commande comme les mises au rebut requièrent une validation ; récupérer les licences inutilisées avant d’acheter de nouveaux logiciels ; fournir une justification claire pour les appareils et abonnements coûteux.
- **Offboarding** : récupérer tous les actifs le dernier jour travaillé, désactiver les comptes dans la console d’administration de chaque logiciel et effacer les appareils avant toute réattribution ou mise au rebut.
- **Naming** : le format de nommage des appareils.

Le bouton **Restore default** rétablit l’exemple initial ; ce que vous aviez rédigé ne peut pas être récupéré.

Les consignes métier constituent une explication destinée à l’IA, et non une règle appliquée par le système. Par exemple, si vous écrivez « tout bon de commande dépassant 50 000 requiert la validation du DAF », l’Approval assistant formulera ses recommandations en conséquence, mais le circuit de validation n’en sera pas modifié ; les personnes autorisées à valider se configurent dans les [paramètres métier](settings.md#who-may-approve).

Par défaut, les rôles IT Asset Manager et IT Support peuvent tous deux modifier les consignes métier.

## Performances

Sur les pages de l’Approval assistant, de MDM difference follow-up et d’Onboarding suggestions, la section **How it did** affiche les exécutions et les échecs des 7 ou 30 derniers jours. Pour l’Approval assistant et MDM difference follow-up, elle affiche également **Accepted**, **Dismissed**, **Waiting** et **Acceptance rate** (la part des suggestions traitées qui ont été acceptées).

En dessous, **Runs** liste les exécutions des 90 derniers jours portant sur les fiches que vous êtes autorisé à consulter, de la plus récente à la plus ancienne, avec possibilité de filtrer par statut. Le contenu d’une suggestion n’est visible que des personnes appelées à trancher ; les autres utilisateurs ne voient que le statut de l’exécution. Une exécution échouée précise la cause de l’échec, par exemple l’absence de modèle disponible, une réponse du modèle illisible ou un délai dépassé.

Form capture ne conserve pas d’historique d’exécutions ; sa page présente à la place les résultats de la réception depuis les bons de livraison ; voir [Réception depuis les bons de livraison](form-capture.md#receiving-from-delivery-notes). Les appels aux modèles sont consignés sous le nom de chaque agent dans **System settings › AI › Usage**.
