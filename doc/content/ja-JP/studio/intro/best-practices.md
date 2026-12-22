---
title: ベストプラクティスガイド
metaDescription: My sessions と My issues の役割を分け、設計・実行・検収の 3 ステップで NocoBase Studio の開発を進め、独立実行に適したタスク仕様をまとめる実践ガイド。
---

<p class="sbp-lead">Studio で効率よく協働する土台は明確な境界にあります。<strong>My sessions で要件相談・方針確定・検収補助を行い、My issues は実行に専念します。</strong>各タスクを実行専用のサブエージェントとして扱うことで、開発フローはシンプルな 3 ステップに収束します。</p>

## 2 つの主要ワークスペース：役割を明確に分ける

[My sessions](../join/runner-agent.md) で話すべきことと、[自分のタスク](../use/my-tasks.md)（My issues）へ任せるべきことを切り分けるのが Studio 活用の第一歩です。

<div class="sbp-grid-2">
  <div class="sbp-card sbp-card-session">
    <div class="sbp-card-head">
      <div class="sbp-card-title">My sessions</div>
      <span class="sbp-badge sbp-badge-primary">メイン対話 · 検討と意思決定</span>
    </div>
    <p class="sbp-card-sub"><strong>要件相談、原因分析、方針設計、検収補助</strong>に使います。</p>
    <ul class="sbp-list">
      <li>曖昧な要件を整理し、業務背景・境界・対象外を明確化</li>
      <li>原因を深く分析し、技術案や UI 案を比較検討</li>
      <li>確定済みの実装方針、簡易プロトタイプ、検収基準を整理</li>
      <li>タスクを分割・作成し、検収時の不具合切り分けを補助</li>
    </ul>
    <div class="sbp-card-foot"><strong>進め方：</strong>自由に議論・深掘りし、不確実な点をすべてここで解消する。</div>
  </div>
  <div class="sbp-card sbp-card-task">
    <div class="sbp-card-head">
      <div class="sbp-card-title">My issues</div>
      <span class="sbp-badge sbp-badge-info">サブエージェント · 実行専用</span>
    </div>
    <p class="sbp-card-sub"><strong>明確な方針を受け取り、最後まで自律的に実装</strong>します。</p>
    <ul class="sbp-list">
      <li>コーディネーターエージェントが段取りを組み、実行エージェントが実装</li>
      <li>コードチェック、ビルド、プレビュー環境の構築を自動実行</li>
      <li>引き渡し前に、タスク説明の検収基準に沿って自己検証を実施</li>
      <li>引き渡しレポートとプレビュー URL を添付し <strong>In review</strong> へ移動</li>
    </ul>
    <div class="sbp-card-foot"><strong>進め方：</strong>具体的で明確な指示だけを渡し、<strong>疑問文は極力避ける</strong>。</div>
  </div>
</div>

<div class="sbp-callout" role="note">
  <div class="sbp-callout-title">最重要ルール：タスクは「実行専用のサブエージェント」として扱い、要件相談をしない</div>
  <p>タスクは非同期オーケストレーションで動きます。タスク内で要件を相談したり細かなやり取りや疑問文を投げたりすると、<strong>1 往復ごとの待ち時間が非常に長くなる</strong>うえ、方針が固まる前に変更が走って<strong>期待どおりにならず手戻りが増えます</strong>。</p>
  <p><strong>推奨する進め方：</strong>相談・切り分け・方針検討は必ず <strong>My sessions</strong> に戻って整理し、タスクへは確定した具体的な指示だけを返します。</p>
</div>

## 連携モデル：1 つのメイン会話から複数タスクへ配分

::figure studio-best-practices-style+studio-sessions-and-tasks | My sessions で要件を明確な実装方針にまとめて配分し、タスク 1・2・3 がそれぞれ独立して実行・引き渡しに集中します。

## シンプルな 3 ステップの開発フロー

煩雑な段階承認や手作業の引き継ぎは不要になり、日常の開発は 3 つのステップに整理されます（[PR プレビュー](../release/previews.md)・[タスクの検収](../use/accept.md)も参照）：

<div class="sbp-steps">
  <div class="sbp-step">
    <div class="sbp-step-num">01</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">エージェントによる方針設計</div>
        <span class="sbp-badge sbp-badge-primary">My sessions</span>
      </div>
      <p><strong>My sessions</strong> でエージェントと要件・境界・実装方針を十分に詰め、必要に応じて NocoBase フロントエンド規約に沿った軽量な簡易プロトタイプを用意します。<strong>実装方針が明確に書かれ、未確認事項が一切残っていないこと</strong>を確認してから、コンテキストと検収基準を揃えてタスクを作成・開始します。</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">02</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">エージェントによる実行</div>
        <span class="sbp-badge sbp-badge-info">My issues</span>
      </div>
      <p>タスク開始後はコーディネーターエージェントが実装・チェック・プレビュー構築まで自動で進めます。実行中の細かな割り込みは避け、<strong>Blocked</strong> で判断を求められた場合や途中で調整したい場合は具体的な指示だけを返信します。複雑な相談は先に <strong>My sessions</strong> で整理します。</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">03</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">エージェントによる検収</div>
        <span class="sbp-badge sbp-badge-success">My issues &amp; My sessions</span>
      </div>
      <p>検収はタスク内の自己検証と、人によるプレビュー確認の 2 段階で行います：</p>
      <div class="sbp-substeps">
        <div class="sbp-substep">
          <div class="sbp-substep-label">第 1 関門 · タスク内での検収基準チェック</div>
          <p><strong>In review</strong> に移る前に、エージェントがタスク説明に明記された<strong>検収基準</strong>に沿って自己検証し、チェック結果・引き渡しレポート・プレビュー URL を提出します。</p>
        </div>
        <div class="sbp-substep">
          <div class="sbp-substep-label">第 2 関門 · プレビュー環境での最終確認（エージェント補助可）</div>
          <p>責任者が<strong>プレビュー環境</strong>で実画面と業務フローを確認します。異常の調査や細部の確認が必要なときは <strong>My sessions</strong> でエージェントに補助させ、問題なければマージして完了します。</p>
        </div>
      </div>
    </div>
  </div>
</div>

## 方針設計で押さえるべき 4 つの注意点

<p class="sbp-desc">実行品質の上限は、ステップ 1 でタスクへ渡す入力の質で決まります。次の 4 点を必ず守ってください：</p>

<div class="sbp-grid-2">
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">注意 01</span>
      <div class="sbp-rule-title">コンテキストを漏らさない</div>
    </div>
    <p>タスクは独立して動作するサブエージェントであり、会話の中で暗黙に合意した前提を自動で補完することはできません。</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">推奨</span>目的・対象範囲・対象外・検収基準までタスク説明だけで完結するよう明記する。</div>
      <div><span class="sbp-no">回避</span>短いタイトルだけ書き、前提条件や業務ルールをエージェントの推測に任せる。</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">注意 02</span>
      <div class="sbp-rule-title">実装方針を未確認事項なしで書き切り、巨大な資料や ZIP を避ける</div>
    </div>
    <p>開始前にすべての判断を確定させ、「要確認 / TBD」を残さないこと。主要ロジック、項目ルール、検収基準は本文へ直接記載し、UI 補足は軽量な簡易プロトタイプにとどめます。</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">推奨</span>確定済みの実装方針を本文へ構造化して記載（TBD ゼロ）＋軽量な単一ページプロトタイプ。</div>
      <div><span class="sbp-no">回避</span>未確定事項を残したまま開始する、または数十ページの仕様書や <code>.zip</code> を丸投げする。</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">注意 03</span>
      <div class="sbp-rule-title">外部リンクをそのまま貼らない</div>
    </div>
    <p>独立した実行環境は個人のログイン状態を持たず閲覧制限リンクを開けないことが多く、リンク先が後から書き換わるリスクもあります。</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">推奨</span>先に <strong>My sessions</strong> で外部資料を読み解き、確定したルールだけをタスク本文へ書き出す。</div>
      <div><span class="sbp-no">回避</span>外部 Wiki や Figma などの URL だけを貼ってエージェントに読ませる。</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">注意 04</span>
      <div class="sbp-rule-title">プロトタイプは NocoBase フロントエンド規約に従う</div>
    </div>
    <p>設計段階から既存の UI 体系に揃えておけば、実装時のスタイル不整合や作り直しを防げます。</p>
    <div class="sbp-pills" aria-label="NocoBase フロントエンド規約の要点">
      <span class="sbp-pill">shadcn/ui コンポーネント</span>
      <span class="sbp-pill">セマンティック Token</span>
      <span class="sbp-pill">PageHeader 主操作 1 つ</span>
      <span class="sbp-pill">DataTable + 行内 … メニュー</span>
      <span class="sbp-pill">Sheet / Dialog / AlertDialog</span>
    </div>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">推奨</span>既存レイアウト・コンポーネント・Token を使って簡易プロトタイプを作り、そのまま実装につなぐ。</div>
      <div><span class="sbp-no">回避</span>規約から外れた独自デザインを描き、アプリ全体と浮いた実装や手戻りを招く。</div>
    </div>
  </div>
</div>

## タスク内のやり取り例：明確な指示 vs 疑問・相談

<p class="sbp-desc">タスクへ返信する前に「疑問文や未確定の判断が含まれていないか」を確認します。迷いがあれば先に <strong>My sessions</strong> へ戻ってください。</p>

<div class="sbp-table-wrap">
  <table class="sbp-table">
    <thead>
      <tr>
        <th style="width:18%">よくある場面</th>
        <th style="width:40%">避けるべき書き方（タスク内で質問・相談）</th>
        <th style="width:42%">推奨（会話で確定し、タスクへは指示のみ）</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>UI 操作の調整</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>「作成フォームはダイアログとドロワーのどちらが使いやすいと思いますか？」</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>「作成フォームを Dialog から右側の中幅 Sheet に変更し、項目は維持。送信成功後に閉じて一覧を再読み込みしてください。」</td>
      </tr>
      <tr>
        <td>プレビューの不具合</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>「プレビューで保存を押しても反応しません。API エラーかフロント側か確認してもらえますか？」</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>まず <strong>My sessions</strong> で原因を特定してから指示：「保存ボタン無反応を修正。バリデーション失敗時は該当項目下にエラーを表示し、成功時のみ送信 API を呼ぶ。」</td>
      </tr>
      <tr>
        <td>途中での範囲変更</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>「ついでに一括エクスポートも追加できそうですか？大変なら今回は不要です。」</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span><strong>My sessions</strong> で今回含めるか別タスク化を決定。含める場合は明示：「一覧ツールバーに CSV エクスポートボタンを追加し、現在の絞り込み結果のみ出力。権限は一覧閲覧と同一。」</td>
      </tr>
    </tbody>
  </table>
</div>

## そのまま使えるタスク説明テンプレート

<p class="sbp-desc"><strong>My sessions</strong> で設計を終え未確認事項がないことを確認したら、次の構成でまとめてから実行を開始します。</p>

```markdown title="タスク説明テンプレート（Markdown）"
## 背景と目的
- 解決したい課題と期待する結果（要点を 1 文で明記）

## 実装方針（確定済み・未確認事項なし）
- 対象画面 / モジュール / API / テーブル：推測に頼らず明記
- 主要な業務ルールと操作仕様（すべて確定、TBD を残さない）：
  1. ルール 1（主要項目、状態遷移、権限境界）
  2. ルール 2（バリデーション表示、空状態、エッジケース）

## 対象外（Out of Scope）
- 今回のタスクで変更しない範囲を明記し、実装の逸脱を防ぐ

## 簡易プロトタイプ（任意）
- NocoBase フロントエンド規約に沿った軽量な単一ページプロトタイプを添付
- 巨大な仕様書、ZIP アーカイブ、閲覧制限のある外部リンクは貼らない

## 検収基準（タスク内自己検証＋プレビュー最終確認）
1. [機能] 検証可能な具体的挙動と期待結果
2. [UI / 規約] NocoBase フロントエンド規約に準拠し、ライト／ダーク・狭幅でも崩れない
3. [境界 / 権限] 異常入力や権限外アクセスが仕様どおりに処理される
4. [引き渡し] 必要なチェックを通過し、プレビュー環境で上記すべてを確認できる
```

<div class="sbp-summary" aria-label="要点まとめ">
  <div class="sbp-summary-item">
    <strong>My sessions = 検討と決定</strong>
    <span>要件相談・原因分析・方針設計・検収補助など、不確実な作業はすべてここで完結させる。</span>
  </div>
  <div class="sbp-summary-item">
    <strong>My issues = 実行専用サブエージェント</strong>
    <span>確定済みの計画と明確な指示だけを渡す。雑談や疑問文を避け、待ち時間と手戻りを減らす。</span>
  </div>
  <div class="sbp-summary-item">
    <strong>高品質な入力 = 一発で仕上げる</strong>
    <span>未確認事項ゼロ・コンテキスト漏れなし・巨大資料と外リンク禁止・プロトタイプは NocoBase 規約準拠。</span>
  </div>
</div>
