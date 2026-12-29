---
title: Skills
description: Give agents methods for SEO, content and competitor analysis with built-in skills, create or import your own, and enable them in a project.
---

A skill is a professional method written for agents, such as how to check for SEO problems or write a competitor comparison. Agents follow the selected skills when they carry out tasks and the daily analysis. NocoReach uses the common `SKILL.md` format, so skills your team already has can be imported as they are.

![The Skills page, listing built-in and custom skills](https://static-docs.nocobase.com/v3/apps/reach/en/skills.webp)

## Built-in skills

The built-in skills cover common growth work:

- **Search and AI search**: SEO audits, AI search optimization, structured data, site structure and pages generated at scale;
- **Content**: content strategy, copywriting, copy editing, documentation, and titles and descriptions;
- **Market and competitors**: competitor research, competitor comparison, user research, product launches and community management;
- **Conversion and data**: conversion optimization and analytics setup.

## Create and import

Click **New skill**. There are three ways:

- **Write**: enter the name, purpose and body yourself;
- **Upload folder**: upload a folder that contains `SKILL.md`;
- **Enter link**: give the address of a public GitHub folder or `SKILL.md`.

![The new skill dialog, where you can write one, upload a folder or enter a link](https://static-docs.nocobase.com/v3/apps/reach/en/new-skill.webp)

A skill can carry up to 20 files of up to 200 KB each. NocoReach only stores the scripts that come with it and never runs them on the server, but an agent may use them on the runtime's computer while carrying out a task. Check the content before importing someone else's skill.

## Enable in a project

Skills are shared by all projects, and each project decides whether to enable them. An enabled skill goes to the agent with every task of that project, to use when it needs it.

Without enabling a skill, you can still choose it for one step of a [playbook](playbooks.md#change-and-copy) or for the [daily analysis](daily-analysis.md#skills-for-the-analysis), where it is used for that work only.
