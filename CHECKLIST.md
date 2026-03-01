# 🐱 猫の細道 — Claude Codeに投げるまでのチェックリスト

---

## ✅ Step 1: GitHubリポジトリ作成（手動）

- [ ] GitHub で `neko-no-hosomichi` リポジトリを作成
  - Public（GitHub Pages用）
  - README.md で初期化してOK
  - ライセンスは任意

---

## ✅ Step 2: ローカルにclone

```bash
cd ~/your-dev-folder
git clone https://github.com/YOUR_USERNAME/neko-no-hosomichi.git
cd neko-no-hosomichi
```

---

## ✅ Step 3: INSTRUCTIONS.md を配置

ダウンロードした `INSTRUCTIONS.md` をリポジトリルートにコピー：

```bash
cp ~/Downloads/INSTRUCTIONS.md ./INSTRUCTIONS.md
git add INSTRUCTIONS.md
git commit -m "add: 開発指示書"
git push
```

---

## ✅ Step 4: GitHub Pages を有効化（手動）

1. GitHub リポジトリ → Settings → Pages
2. Source: **Deploy from a branch**
3. Branch: **main** / **/ (root)**
4. Save

※ ゲーム完成後に `https://YOUR_USERNAME.github.io/neko-no-hosomichi/` でアクセス可能になる

---

## ✅ Step 5: Claude Code で開発開始

```bash
cd neko-no-hosomichi
claude
```

Claude Codeが起動したら：

```
INSTRUCTIONS.md を読んで、Phase 0 から順番に実装して。
各Phase完了ごとに報告して、確認してから次に進んで。
```

---

## Phase ごとの確認ポイント

### Phase 0 完了時（trail-sdk.js）
- [ ] `shared/trail-sdk.js` が作られた
- [ ] `console.log` でready/gameOverが動く

### Phase 1 完了時（問題生成）
- [ ] 全20問が生成された（4グループ×5問）
- [ ] 各問題に解答（solution）がある
- [ ] 解答が検証を通っている

### Phase 2 完了時（ゲームロジック）
- [ ] クリックでパス構築できる
- [ ] アンドゥ（1つ戻る）できる
- [ ] 全マス踏破+ゴール到達でクリア判定
- [ ] ステージ進行・解放ロジック動作

### Phase 3 完了時（UI）
- [ ] 猫SVG・壁デザイン確認
- [ ] タイトル画面のグループ表示・ロック表示
- [ ] クリア演出
- [ ] モバイルでの表示

### Phase 4 完了時（TrailSDK連携）
- [ ] クリア時にconsoleにgameOver出力される
- [ ] score にALT報酬値（3/5/15/30）が入っている

### Phase 5 完了時（テスト）
- [ ] 全20問プレイ可能
- [ ] 進行ロジック正常
- [ ] `git push` → GitHub Pages で動作確認

---

## 🚀 公開

```bash
git add -A
git commit -m "feat: 猫の細道 v1.0"
git push
```

GitHub Pages URL: `https://YOUR_USERNAME.github.io/neko-no-hosomichi/`
