---
title: チェックとプレビューを設定する
description: GitHub を例に、リポジトリのチェック結果の取得元と PR プレビューのビルド方法を設定します。
---

新しいリポジトリでは、まずエージェントにセルフチェックと PR プレビューのビルドを任せます。チェックの取得元とプレビューのビルド方法は別々に選べるので、既存の CI も引き続き使えます。

## チェックの取得元を選ぶ

**Project settings › Code repositories** を開きます。新しいリポジトリでは **Checks** を既定のセルフチェックのままにします。

GitHub Actions で既にチェックを実行している場合は、**Checks** を編集して **GitHub Actions** を選び、保存します。Studio が GitHub から結果を取得します。

![リポジトリのチェック取得元に GitHub Actions を選ぶ](https://static-docs.nocobase.com/studio-guide-en-checks-20261127-a6340eebb255.webp)

## プレビューのビルド方法を選ぶ

1. 同じリポジトリの **Previews** を編集します。
2. **Agent build** を選んで保存します。引き渡し時にエージェントがプロジェクトのスクリプトでアプリをビルドし、プレビューを公開します。プレビューが不要な場合は **No build** を選びます。

![Previews でビルド方法を選ぶ](https://static-docs.nocobase.com/studio-guide-en-preview-20261127-ad12d3e0f876.webp)

## 次のステップ

設定が完了したら、プロジェクトに[メンバーを招待](invite.md)します。ほかの設定は[リポジトリのチェック](../configure/checks.md)と [PR プレビューの設定](../configure/pr-previews.md)を参照してください。

初期化では通常、既定のブランチに直接プッシュします。最初の開発タスクに PR ができたら、そのタスクの **Code & previews** でチェック結果とコミットを確認します。プレビューが有効なら[アプリを開いて変更を確認します](../release/previews.md)。
