---
title: "Knowledge gaps"
description: "NocoSupport enregistre les questions auxquelles la base de connaissances n’a pas permis de répondre lors de la rédaction d’un brouillon, et peut suggérer quel article compléter et quel contenu rédiger."
---

Lorsque l’Agent [rédige un brouillon de réponse](summary-and-drafts.md#draft-a-reply) et que la base de connaissances ne permet pas de répondre à la question du client, il enregistre cette question en tant que **Knowledge gap**. Une fois la réponse ajoutée à la base de connaissances, la même question pourra faire l’objet d’un brouillon directement la prochaine fois.

## La page Knowledge gaps

Ouvrez **Knowledge gaps** dans la barre latérale. L’onglet **Open** répertorie les questions qui n’ont pas encore été comblées, en indiquant pour chaque ligne la **Question**, le **Ticket** d’origine et la date de détection (**Found**). L’onglet **Resolved** liste les questions déjà comblées, en précisant qui les a marquées comme résolues et quand.

Une fois la réponse ajoutée dans la base de connaissances, cliquez sur **Mark resolved**. Si elle n’a pas été complétée correctement, vous pouvez la rouvrir avec **Reopen**.

![La page Knowledge gaps, listant les questions ouvertes et les conseils sur le contenu à ajouter](https://static-docs.nocobase.com/v3/apps/support/knowledge-gaps.webp)

<span id="advice-on-what-to-add"></span>
## Conseils sur le contenu à ajouter

Ouvrez un Knowledge gap et cliquez sur **Get advice**. L’Agent parcourt la base de connaissances et détermine où placer la réponse :

| Section | Contenu |
| --- | --- |
| **Where it belongs** | Quelle section de quel article existant enrichir, quel article interne remanier pour le rendre public, ou quel nouvel article public ou interne créer |
| **What it should answer** | Les points auxquels l’article doit répondre |
| **Text you can use** | Un texte prêt à être copié dans l’article. Si le ticket ne contient pas encore de réponse confirmée, aucun texte n’est proposé |
| **Still to find out** | Les éléments à vérifier auprès de vos collègues avant de rédiger |

Cliquez sur le lien pour ouvrir l’article à compléter ou rédiger un nouvel article. Si le résultat ne vous convient pas, cliquez sur **Ask again**.

Pour obtenir ces conseils, l’Agent doit être activé, de même que la capacité **Knowledge gap advice** sur la [page Agent](agents.md).

## À consulter avec Insights

Les Knowledge gaps montrent les questions auxquelles l’Agent n’a pas su répondre, tandis qu’[Insights](insights.md) met en lumière les sujets les plus abordés par vos clients récemment. Consultez-les ensemble pour savoir quels articles compléter en priorité.
