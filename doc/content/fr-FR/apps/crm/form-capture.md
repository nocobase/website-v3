---
title: "Saisie de formulaires"
description: "L’agent Form capture transforme du texte collé en formulaire de nouveau lead ou de nouvelle opportunité, et complète une nouvelle entreprise depuis le web à partir de son seul nom."
---

L’agent **Form capture** vous aide à remplir le formulaire lors de la création d’un lead, d’une opportunité ou d’une entreprise : il structure un e-mail, un historique de discussion ou des notes que vous collez dans le formulaire de lead ou d’opportunité, ou bien, à partir du seul nom d’une entreprise, recherche ses informations publiques sur le web pour remplir sa fiche. Il se contente de préremplir le formulaire. Vous vérifiez et enregistrez : il n’enregistre jamais rien de lui-même.

<span id="when-to-use-it"></span>
## Quand l’utiliser

L’agent Form capture ne dispose d’aucun déclencheur et ne s’exécute jamais seul. Lorsqu’il est activé, **New lead**, **New opportunity** et **New company** s’ouvrent sur **Organise with AI** ; basculez sur **Fill in a form** pour remplir le formulaire vous-même.

Sur sa page, **Forms** liste ces trois formulaires, chacun avec son propre interrupteur. Lorsqu’un formulaire est désactivé, la création ouvre directement le formulaire classique, sans **Organise with AI** ; lorsque les trois sont désactivés, la carte affiche **Off**. Par défaut, seuls les administrateurs peuvent modifier ces interrupteurs. Si aucun modèle n’est configuré, la création ouvre également le formulaire directement.

Comme cet agent ne génère pas de suggestions, il ne dispose ni d’historique d’exécutions ni de taux d’acceptation.

<span id="new-lead"></span>
## Nouveau lead

Collez un e-mail, un fil de discussion ou des notes prises lors d’un salon ou d’un appel dans **Text to organise**, et l’agent Form capture remplit le formulaire. Rien n’est enregistré tant que vous n’avez pas vérifié et validé la création.

Il crée un lead par demande. Plusieurs personnes d’une même entreprise exprimant le même besoin donnent un seul lead : l’interlocuteur principal devient le contact du lead, et les autres personnes, accompagnées de ce que le texte mentionne à leur sujet, sont placées dans **Original message**. Des personnes d’entreprises différentes, ou des besoins sans lien émanant d’une même entreprise, donnent des leads distincts. Les collaborateurs de votre propre entreprise ne deviennent jamais des leads.

![Organise with AI transformant des notes de salon portant sur deux personnes en un seul lead, avec le texte d’origine à côté du formulaire](https://static-docs.nocobase.com/v3/apps/crm/lead-capture.png)

Lors de votre vérification :

- Les champs marqués **Check** contiennent des valeurs qui ne figuraient pas explicitement dans le texte, par exemple une taille d’entreprise estimée à partir d’un effectif. Les champs vides étaient absents du texte.
- **Set for all** définit en une fois le responsable et la source de tous les leads.
- **Possibly already in the CRM** liste les fiches susceptibles d’être des doublons, signalées par **(same person)** ou **(same company)**. **Merge into it…** ajoute le texte collé au lead existant au lieu d’en créer un nouveau ; voir [Leads en doublon et fusion](leads.md#duplicate-leads-and-merging).
- Vous pouvez modifier **Your text** et cliquer sur **Organise again**, ou indiquer un ajustement dans **Tell AI what to change**, par exemple « Définir la source des deux sur Recommandation client ». L’IA modifie uniquement ce que vous précisez et conserve vos propres retouches.

Les valeurs sont rédigées dans la langue du texte collé. Le texte que vous collez n’est pas enregistré. Seuls les leads que vous cochez sont créés ; lorsque **Run Lead follow-up once created** est coché, l’agent [Lead follow-up](lead-follow-up.md) analyse immédiatement chaque nouveau lead.

## Nouvelle opportunité

Collez un texte — par exemple un e-mail client portant sur un achat complémentaire, un renouvellement ou un avis d’appel d’offres — et l’agent Form capture préremplit une opportunité : nom, entreprise, étape, montant et devise, date de clôture, source, type d’affaire, description et interlocuteurs côté client avec leurs rôles.

- L’entreprise est associée à une entreprise existante, et les personnes aux contacts de cette entreprise. Les personnes introuvables sont marquées **New** et créées comme contacts en même temps que l’opportunité.
- Si l’entreprise possède déjà des opportunités en cours, la vérification les liste afin d’éviter de créer deux fois la même affaire.
- L’étape est déterminée d’après les éléments concrets du texte, en privilégiant l’étape la plus en amont en cas de doute.
- Un montant accompagné d’une unité, comme « 500k », est converti en nombre complet.

Au besoin, précisez un ajustement dans **Tell AI what to change**.

<span id="new-company"></span>
## Nouvelle entreprise

Lors de la création d’une entreprise, saisissez **Company name** et ajoutez ce que vous savez, par exemple sa ville ou son site web, dans **What you know (optional)**. L’agent Form capture effectue une recherche sur le web (environ une demi-minute) et remplit le formulaire de l’entreprise : raison sociale, site web, page LinkedIn, secteur, effectif, chiffre d’affaires annuel, localisation et courte présentation.

- **Sources** liste les pages web consultées. Les valeurs issues directement de ces pages ne sont pas marquées à vérifier ; celles qui ont été déduites le sont.
- **Already in the CRM** liste les entreprises portant le même nom.
- **Search again** relance la recherche.

La recherche web utilise le modèle de l’agent Form capture ; pour les modèles compatibles avec la recherche web, voir [Recherche web](agents.md#web-search).

## Ajuster la mise en forme

Choisissez le modèle, les skills et les instructions dans **Settings** sur la page **Form capture** ; voir [Modèles, skills et instructions](agents.md#models-skills-and-instructions). Le skill par défaut est `form-capture`, qui précise comment remplir le formulaire à partir du texte, notamment dans quels cas marquer un champ **Check**. Voir [Skills](agents.md#skills).
