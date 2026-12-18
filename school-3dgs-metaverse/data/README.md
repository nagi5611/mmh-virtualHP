# LCC2 データの本番配置

Git には含めません（合計数百 MB）。次のフォルダ構造を **そのまま** サーバーへ配置してください。

## ディレクトリ構造（必須）

```
school-3dgs-metaverse/data/
  ver02/lcc2-result/
    20261213matsuyamaminami-2.lcc2
    data/3dgs/*.sog
    data/mesh/*
    info/*
  ver03/lcc2-result/
    20261213matsuyamaminami-3.lcc2
    data/3dgs/*.sog
    data/mesh/*
    info/*
```

ローカル例（Windows）:

- `D:\myprojects\meta\大川技研様\3DGSmodel\3DGSmodel\ver02\lcc2-result\`
- `D:\myprojects\meta\大川技研様\3DGSmodel\3DGSmodel\ver03\lcc2-result\`

## 本番パス（Xserver）

リポジトリの公開ルート = `~/mmh-virtual.jp/public_html` のとき:

| ローカル | 本番 |
|----------|------|
| `ver02\lcc2-result\*` | `public_html/school-3dgs-metaverse/data/ver02/lcc2-result/` |
| `ver03\lcc2-result\*` | `public_html/school-3dgs-metaverse/data/ver03/lcc2-result/` |

`rsync` 例（鍵とホストは環境に合わせる）:

```bash
rsync -avz --progress \
  "/path/to/3DGSmodel/ver02/lcc2-result/" \
  USER@HOST:~/mmh-virtual.jp/public_html/school-3dgs-metaverse/data/ver02/lcc2-result/

rsync -avz --progress \
  "/path/to/3DGSmodel/ver03/lcc2-result/" \
  USER@HOST:~/mmh-virtual.jp/public_html/school-3dgs-metaverse/data/ver03/lcc2-result/
```

## ポスター画像（任意だが推奨）

読み込み中のぼかし背景用:

```bash
# ver02
cp ver02/lcc2-result/info/thumb.jpg ../assets/poster-light.jpg
# ver03
cp ver03/lcc2-result/info/thumb.jpg ../assets/poster-quality.jpg
```

配置先: `school-3dgs-metaverse/assets/poster-light.jpg` と `poster-quality.jpg`

## XGRIDS 表記

ページに次の文言を表示しています（ライセンス要件）:

**Data Organization Format originated from XGRIDS**

## 動作確認チェックリスト

1. [ ] `https://mmh-virtual.jp/school-3dgs-metaverse/` で2択が表示される
2. [ ] `?mode=light` でビューアが開き、`.lcc2` が 200 で返る
3. [ ] `?mode=quality` 同上
4. [ ] 開発者ツール Network: `.sog` が視点移動に応じて **順次** 取得される（全ファイル一括ではない）
5. [ ] 404 が `data/3dgs/` 配下に出ていない

## モードとファイルの対応

| モード | URL | インデックス |
|--------|-----|--------------|
| 軽量化 | `index.html?mode=light` | `data/ver02/lcc2-result/20261213matsuyamaminami-2.lcc2` |
| 構成重視 | `index.html?mode=quality` | `data/ver03/lcc2-result/20261213matsuyamaminami-3.lcc2` |