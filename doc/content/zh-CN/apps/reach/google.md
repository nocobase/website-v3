---
title: 连接 Google
description: 创建 Google OAuth 客户端并授权，选择 GA4 媒体资源和 Search Console 站点，然后同步历史数据并启用每日更新。
---

一次 Google 授权同时用于 GA4 和 Search Console，提供访问、事件、搜索表现和成果对比的数据。NocoReach 只读取数据，不会修改你的 Google 设置。

![连接 Google 的面板，显示授权账号和选中的资源](https://static-docs.nocobase.com/v3/apps/reach/zh-CN/google.webp)

## 授权

NocoReach 使用你自己的 Google OAuth 客户端，由管理员配置一次：

1. 在 [Google Cloud](https://console.cloud.google.com/) 中创建或选择一个项目。
2. 启用 **Google Analytics Admin API**、**Google Analytics Data API** 和 **Google Search Console API**。
3. 创建“Web 应用”类型的 OAuth 客户端，把 NocoReach 显示的回调地址加入“已获授权的重定向 URI”。
4. 在“受众”中把应用发布为正式版。处于测试状态时，授权每 7 天失效一次。
5. 在**设置 › 数据接入**中打开 Google，填写客户端 ID 和密钥并保存。

然后点击**授权 Google 账号**，用可以访问 GA4 和 Search Console 的账号登录，并勾选页面上的两项权限。密钥和授权信息加密保存。

## 选择 GA4 和 Search Console

选择与这个项目网站对应的 GA4 媒体资源和 Search Console 站点。列表中没有需要的资源时，检查授权账号在 Google 中的访问权限。

Search Console 建议选择覆盖整个域名的网域资源，包含所有子域名和协议。

更换资源后，原来的数据会保留但不再显示，换回时恢复。正在观察效果的任务可能因此显示数据不足。

## 同步

第一次同步建议选择**最近 56 天**，这样最近 28 天可以与前 28 天对比，然后点击**立即同步**。更早的页面历史会在后台继续读取。再开启**启用每日更新**，NocoReach 每天自动同步，并重新读取最近 7 天，补上 Google 延后更新的数据。

Search Console 的数据通常晚 2–3 天，GA4 最近两天的数据可能还会变化。

Google 拒绝访问或授权失效时，在同一个面板中重新授权，已同步的数据不受影响。服务器需要通过代理访问 Google 时，见[代理与出网](projects-network-schedules.md#代理与出网)。
