---
name: mmh-virtualhp-prod-ssh
description: >-
  Connect to mmh-virtualHP production on Xserver (エックスサーバー) over SSH from
  Cursor Cloud Agents. Use for deploying public_html, inspecting logs, running
  remote commands, or verifying production paths. Requires app secrets
  XSERVER_SSH_PRIVATE_KEY, XSERVER_USER_NAME, XSERVER_SERVER_ID.
---

# mmh-virtualHP 本番サーバー SSH（Xserver）

**サイト**: `https://mmh-virtual.jp`（リポジトリ内の公開 URL と一致）

**ホスティング**: エックスサーバー。サイト実体の Git 作業コピーは **`~/mmh-virtual.jp/public_html`**。`~/public_html` は別用途なので混同しない。

## いつ使うか

- 本番 `~/mmh-virtual.jp/public_html` のファイル確認・デプロイ後の検証
- PHP / 静的ファイルの存在確認
- 本番のみにある設定（`config.php` 等）の有無確認（**内容をチャットに貼らない**）

## 前提（Cursor Cloud Agent）

このリポジトリ用 Cloud 環境に、次の **App Secrets** がバインドされていること（値はダッシュボードのみ。チャットに貼らない）:

| シークレット名 | 用途 |
|----------------|------|
| `XSERVER_SSH_PRIVATE_KEY` | OpenSSH 秘密鍵（**パスフレーズなし**。接続に使用） |
| `XSERVER_USER_NAME` | SSH ユーザー（例: `buildtc`） |
| `XSERVER_SERVER_ID` | ホスト名（例: `sv16902.xserver.jp`） |

オプション（現状は未注入または別用途）:

| シークレット名 | 備考 |
|----------------|------|
| `PROD_SSH_HOST` / `PROD_SSH_USER` / `PROD_SSH_PORT` | ホスト情報のエイリアス（`buildtc.xsrv.jp` 等） |
| `PROD_SSH_KEY` | **暗号化鍵のため、そのままでは BatchMode 接続不可**（`ssh-keygen -y` が失敗）。パスフレーズがある場合は `XSERVER_SSH_KEY_PASSPHRASE` を環境に注入してから使う |
| `XSERVER_SSH_KEY_PASSPHRASE` | バインド定義はあるが、エージェント VM に無い場合がある |

**エージェント VM での確認（名前だけ）:**

```bash
env | grep -E '^(XSERVER_|PROD_SSH_)' | cut -d= -f1
```

## 接続パラメータ（検証済み）

| 項目 | 値 |
|------|-----|
| ホスト | `$XSERVER_SERVER_ID`（`sv16902.xserver.jp`） |
| ポート | `10022`（Xserver 標準） |
| ユーザー | `$XSERVER_USER_NAME`（`buildtc`） |
| 鍵 | 環境変数 `XSERVER_SSH_PRIVATE_KEY` を一時ファイルに書き出して `-i` で指定 |

**検証日**: 2025-12-13（JST）。`hostname` が `sv16902.xserver.jp`、`pwd` が `/home/buildtc`、`public_html` が存在することを確認。

## エージェント用：接続テスト（非対話）

秘密鍵・パスフレーズをログに出さない。失敗時も `ssh` の詳細ログをユーザーに転載しない。

```bash
set -euo pipefail
KEY_FILE=$(mktemp)
chmod 600 "$KEY_FILE"
printf '%s\n' "$XSERVER_SSH_PRIVATE_KEY" > "$KEY_FILE"

ssh -i "$KEY_FILE" \
  -p 10022 \
  -o BatchMode=yes \
  -o StrictHostKeyChecking=accept-new \
  -o ConnectTimeout=25 \
  -o LogLevel=ERROR \
  "${XSERVER_USER_NAME}@${XSERVER_SERVER_ID}" \
  'echo OK; hostname; id -un; test -d public_html && echo public_html=ok'

rm -f "$KEY_FILE"
```

## 本番デプロイ（git fast-forward・動的データ保護）

**方針**: 静的コードのみ `origin/main` で更新。お知らせ JSON・富岳成果物・アップロード類は上書きしない。

詳細と対象一覧: リポジトリ `scripts/DEPLOY.md` / `scripts/deploy-dynamic-data.manifest`

```bash
cd ~/mmh-virtual.jp/public_html
bash scripts/xserver-deploy-remote.sh
```

Windows / Cloud Agent から:

```powershell
powershell -File scripts/deploy-xserver-production.ps1
```

スクリプトは退避 → `git merge --ff-only origin/main` → 復元を行う。**`git stash push -u` は使わない**（未追跡アップロードを退避しない）。

## リモート作業の慣例

- サイト本体は `~/mmh-virtual.jp/public_html/`。
- **本番の `config.php` や鍵はリポジトリにコミットしない**（デプロイ manifest でも退避・復元対象）。
- 動的データのパスは `scripts/deploy-dynamic-data.manifest` を更新して管理する。

## 対話 SSH（人間がターミナルで繋ぐ場合）

Cloud Agent 以外では、同じホスト・ユーザー・ポート 10022・登録済み秘密鍵をローカルの `~/.ssh` に置く。鍵素材は App Secrets から取得し、**リポジトリに保存しない**。

## トラブルシュート

| 症状 | 対処 |
|------|------|
| `Load key ... error in libcrypto` | 鍵が暗号化されている、または改行が壊れている。`XSERVER_SSH_PRIVATE_KEY` を使う。`printf '%s\n' "$VAR"` で書き出す |
| `Permission denied (publickey)` | ユーザー・ホスト・鍵の組み合わせを確認。`PROD_SSH_*` だけでは鍵が暗号化の場合あり |
| 接続タイムアウト | Cloud Agent の egress が許可されているか `cursor-cloud network-info` で確認 |
| シークレットが空 | [Apps > App Secrets](https://cursor.com/dashboard/apps/security/secrets) で `XSERVER_*` をバインド |

## やってはいけないこと

- 秘密鍵・`config.php` の中身をコミット、PR、チャットに貼る
- `PROD_SSH_KEY` を平文でファイルに永続化してリポジトリに置く
- 本番で破壊的コマンド（`rm -rf public_html` 等）をユーザー明示なしに実行する