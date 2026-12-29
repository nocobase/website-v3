---
title: Skills
description: 使用内置 Skills 为 Agent 提供 SEO、内容和竞品分析方法，新建或导入自己的 Skill，并在项目中启用。
---

Skill 是写给 Agent 的专业方法，例如怎样检查 SEO 问题、怎样写竞品对比。Agent 执行任务和每日分析时，会按选中的 Skill 工作。NocoReach 使用通用的 `SKILL.md` 格式，团队已有的 Skill 可以直接导入。

![Skills 页面，列出内置和自建的 Skill](https://static-docs.nocobase.com/v3/apps/reach/zh-CN/skills.webp)

## 内置 Skills

内置 Skills 覆盖常见的增长工作：

- **搜索与 AI 搜索**：SEO 检查、AI 搜索优化、结构化数据、网站结构、批量生成页面；
- **内容**：内容策略、文案撰写、文案修改、文档写作、标题和描述；
- **市场与竞品**：竞品调研、竞品对比、用户研究、产品发布、社区运营；
- **转化与数据**：转化优化、数据统计设置。

## 新建与导入

点击**新建 Skill**，有三种方式：

- **填写**：直接写名称、用途和正文；
- **上传文件夹**：上传包含 `SKILL.md` 的文件夹；
- **填链接**：填写公开的 GitHub 文件夹或 `SKILL.md` 地址。

![新建 Skill 的弹窗，可以填写、上传文件夹或填链接](https://static-docs.nocobase.com/v3/apps/reach/zh-CN/new-skill.webp)

一个 Skill 最多附带 20 个文件，每个不超过 200 KB。NocoReach 只保存附带的脚本，不会在服务器上运行它们；执行任务时，Agent 可能在运行环境所在的电脑上使用。导入他人的 Skill 前，请先检查内容。

## 在项目中启用

Skill 由所有项目共用，每个项目分别决定是否启用。启用后，它会随这个项目的每个任务交给 Agent，由 Agent 按需使用。

不启用时，仍然可以在[做法](playbooks.md#修改与复制)的某一步或[每日分析](daily-analysis.md#分析用的-skill)中单独选择，只在对应的工作中使用。
