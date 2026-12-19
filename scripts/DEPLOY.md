# 本番デプロイ（mmh-virtual.jp / Xserver）

公開ルート: `~/mmh-virtual.jp/public_html`（Git 作業コピー）

## 方針

- **デプロイするもの**: `origin/main` の静的コード・スタイル・ビューア等（Git 追跡のアプリ本体）
- **デプロイしないもの**: 管理画面・API・本番運用で更新される **動的データ**（JSON カタログ、アップロード成果物、トークン、ログ、サーバー固有設定など）

動的データの一覧は `scripts/deploy-dynamic-data.manifest`（rsync 用は `scripts/deploy-rsync-excludes.txt`）。

PHP のセッションはサーバー側のセッション保存領域にあり、`public_html` 外のことが多いです。この手順の対象は **公開ディレクトリ内** の動的ファイルです。

## 推奨: Git fast-forward（退避→merge→復元）

Cloud Agent / Windows（Git Bash + SSH）:

```powershell
# 環境変数: XSERVER_SSH_PRIVATE_KEY, XSERVER_SERVER_ID, XSERVER_USER_NAME (任意)
powershell -File scripts/deploy-xserver-production.ps1
```

サーバー上で直接:

```bash
cd ~/mmh-virtual.jp/public_html
bash scripts/xserver-deploy-remote.sh
```

### スクリプトの動き

1. `scripts/deploy-dynamic-data.manifest` に従い、本番の動的ファイル/ディレクトリを一時退避
2. 追跡済み JSON には `git update-index --skip-worktree` を設定（存在する場合）
3. `git fetch origin main` → `git merge --ff-only origin/main`
   - **`git stash push -u` は使わない**（未追跡アップロードを巻き込まない）
4. 退避分を復元（本番データで上書き）
5. 必要なら tracked のみ stash pop

## rsync で配信する場合（参考）

リポジトリから直接 rsync するときは除外ファイルを使う:

```bash
rsync -av --delete \
  --exclude-from=scripts/deploy-rsync-excludes.txt \
  ./build-or-checkout/ \
  USER@HOST:~/mmh-virtual.jp/public_html/
```

`--delete` は除外パス外のみに効く。除外リストに動的ディレクトリを必ず含めること。

## デプロイ後の確認例

```bash
curl -sI https://mmh-virtual.jp/school-3dgs-metaverse/ | head -1
git -C ~/mmh-virtual.jp/public_html log -1 --oneline
```

## 関連

- SSH 接続: `.cursor/skills/mmh-virtualhp-prod-ssh/SKILL.md`
- LCC2 データ配置: `school-3dgs-metaverse/data/README.md`