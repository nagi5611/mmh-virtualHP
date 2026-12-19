#!/usr/bin/env bash
# 本番 ~/mmh-virtual.jp/public_html へ origin/main を fast-forward デプロイ。
# 動的データは退避→merge→復元し、skip-worktree で追跡 JSON の上書きも防ぐ。
set -euo pipefail

REPO_DIR="${DEPLOY_REPO_DIR:-$HOME/mmh-virtual.jp/public_html}"
MANIFEST_REL="scripts/deploy-dynamic-data.manifest"
BRANCH="${DEPLOY_BRANCH:-main}"

cd "$REPO_DIR"

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    echo "deploy_error=not_a_git_repo" >&2
    exit 1
fi

git fetch origin "$BRANCH"

manifest_path="$REPO_DIR/$MANIFEST_REL"
if [ ! -f "$manifest_path" ]; then
    git show "origin/$BRANCH:$MANIFEST_REL" > /tmp/deploy-dynamic-data.manifest.$$
    manifest_path="/tmp/deploy-dynamic-data.manifest.$$"
fi

BACKUP_DIR="$(mktemp -d)"
cleanup() {
    rm -rf "$BACKUP_DIR"
    rm -f "/tmp/deploy-dynamic-data.manifest.$$"
}
trap cleanup EXIT

backup_entry() {
    local spec="$1"
    local kind="${spec%%:*}"
    local rel="${spec#*:}"
    [ -z "$rel" ] || [ "$rel" = "$spec" ] && return 0

    local dest="$BACKUP_DIR/$rel"
    if [ "$kind" = "dir" ]; then
        if [ -d "$rel" ]; then
            mkdir -p "$(dirname "$dest")"
            cp -a "$rel" "$dest"
        fi
    elif [ "$kind" = "file" ]; then
        if [ -f "$rel" ]; then
            mkdir -p "$(dirname "$dest")"
            cp -a "$rel" "$dest"
            git update-index --skip-worktree "$rel" 2>/dev/null || true
        fi
    fi
}

restore_entry() {
    local spec="$1"
    local kind="${spec%%:*}"
    local rel="${spec#*:}"
    [ -z "$rel" ] || [ "$rel" = "$spec" ] && return 0

    local src="$BACKUP_DIR/$rel"
    if [ "$kind" = "dir" ]; then
        if [ -d "$src" ]; then
            mkdir -p "$rel"
            # 本番の内容を優先（デプロイで消えたアップロードを戻す）
            if command -v rsync >/dev/null 2>&1; then
                rsync -a "$src/" "$rel/"
            else
                cp -a "$src/." "$rel/"
            fi
        fi
    elif [ "$kind" = "file" ]; then
        if [ -f "$src" ]; then
            mkdir -p "$(dirname "$rel")"
            cp -a "$src" "$rel"
            git update-index --skip-worktree "$rel" 2>/dev/null || true
        fi
    fi
}

while IFS= read -r line || [ -n "$line" ]; do
    line="${line%%#*}"
    line="$(echo "$line" | tr -d '[:space:]')"
    [ -z "$line" ] && continue
    backup_entry "$line"
done < "$manifest_path"

# git stash -u は使わない（未追跡アップロードを巻き込まない）
git merge --ff-only "origin/$BRANCH"

while IFS= read -r line || [ -n "$line" ]; do
    line="${line%%#*}"
    line="$(echo "$line" | tr -d '[:space:]')"
    [ -z "$line" ] && continue
    restore_entry "$line"
done < "$manifest_path"

echo "deploy_ok=1"
echo "deploy_head=$(git rev-parse HEAD)"
git log -1 --oneline