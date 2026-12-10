<?php
declare(strict_types=1);
require_once __DIR__ . '/../../dev-admin-unified/config.php';
$fugakuRecaptchaSiteKey = defined('RECAPTCHA_SITE_KEY') ? RECAPTCHA_SITE_KEY : '';
$fugakuRecaptchaAction = defined('RECAPTCHA_DOWNLOAD_ACTION') ? RECAPTCHA_DOWNLOAD_ACTION : 'download';
?>
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ばーちゃるず ｜ 富岳研究成果物ポータル</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Noto+Sans+JP:wght@400;500;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="fugaku-portal.css">
</head>
<body>

<header class="site-head">
    <div class="wrap head-inner">
        <div class="brand-block">
            <a class="portal-link" href="../index.html">開発ポータル</a>
            <a class="brand" href="./" aria-label="「富岳」成果物一覧">
                <span class="brand-title">「富岳」成果物一覧</span>
            </a>
        </div>
        <img class="powered-by-fugaku" src="assets/powered-by-fugaku.png" width="200" height="40" alt="Powered by FUGAKU">
    </div>
</header>

<main>
    <section class="hero">
        <div class="wrap">
            <div class="kicker">Supercomputer “Fugaku” / Open Deliverables</div>
            <h1>富岳で生まれた研究成果を、<br>だれでも使える形で。</h1>
            <p>ばーちゃるずは、スーパーコンピュータ「富岳」を活用した実験・研究の成果物を公開しています。<br>解析データ、可視化データ、論文、解析コードをダウンロードいただけます。</p>
            <dl class="hero-meta" id="heroMeta">
                <div><dt>公開成果物</dt><dd id="heroCount">—<span>件</span></dd></div>
                <div><dt>総公開容量</dt><dd id="heroSize">—<span></span></dd></div>
                <div><dt>最終更新</dt><dd id="heroUpdated">—</dd></div>
                <div><dt>利用条件</dt><dd>申請制<span>／無償</span></dd></div>
            </dl>
        </div>
    </section>

    <section class="wrap" data-screen-label="01 成果物一覧" id="list">
        <div class="toolbar">
            <div class="search">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="7" cy="7" r="4.6"/><path d="M10.4 10.4 14 14"/></svg>
                <input type="search" id="q" placeholder="成果物名・キーワードで検索" aria-label="成果物を検索">
            </div>
            <div class="sort">
                <span>並び順</span>
                <select id="sort" aria-label="並び順">
                    <option value="new">新しい順</option>
                    <option value="size">容量が大きい順</option>
                    <option value="name">名称順</option>
                </select>
            </div>
        </div>

        <div class="filters" id="filters">
            <button type="button" class="chip is-on" data-cat="すべて">すべて</button>
            <button type="button" class="chip" data-cat="解析データ">解析データ</button>
            <button type="button" class="chip" data-cat="論文">論文</button>
            <button type="button" class="chip" data-cat="コード">コード</button>
            <span class="result-count" id="count">—</span>
        </div>

        <div class="list">
            <div class="row-head">
                <span>成果物</span><span>区分</span><span>形式・容量</span><span>更新日</span><span>ダウンロード</span>
            </div>
            <div id="rows" aria-live="polite">
                <p class="empty" style="border-bottom:0">読み込み中…</p>
            </div>
            <div class="empty" id="empty" hidden>条件に一致する成果物はありません。</div>
        </div>
    </section>
</main>

<footer class="site-foot">
    <div class="wrap">
        <div class="foot-inner">
            <div>
                <div class="foot-brand"><span class="brand-mark">V</span><b>ばーちゃるず</b></div>
                <p class="foot-note">本サイトの成果物は、スーパーコンピュータ「富岳」の計算資源（課題番号 2024-XXXX）を利用して作成されました。ダウンロードには利用許諾への同意と、利用者情報のご入力が必要です。</p>
            </div>
            <nav class="foot-links" aria-label="フッターナビゲーション">
                <a href="#list">成果物一覧</a>
                <a href="../policy/">利用許諾</a>
                <a href="../policy/">プライバシー</a>
                <a href="mailto:developer@mmh-virtual.jp">お問い合わせ</a>
            </nav>
        </div>
    </div>
</footer>

<div class="overlay" id="overlay" hidden>
    <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlTitle">
        <div class="dl-head">
            <div class="dl-kicker">Download Request</div>
            <h2 id="dlTitle">成果物のダウンロード</h2>
            <button type="button" class="dl-close" id="dlClose" aria-label="閉じる">
                <svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" stroke-width="1.4"><path d="M2 2l10 10M12 2L2 12"/></svg>
            </button>
            <div class="dl-file">
                <span class="dl-file-name" id="dlFileName">—</span>
                <span class="dl-file-meta" id="dlFileMeta">—</span>
            </div>
        </div>

        <form class="dl-body" id="dlForm" novalidate>
            <div class="field">
                <label for="fName">氏名 <span class="req">必須</span></label>
                <input type="text" id="fName" name="name" placeholder="例：山田 太郎" autocomplete="name">
                <div class="err" id="eName">氏名を入力してください。</div>
            </div>
            <div class="field">
                <label for="fMail">メールアドレス <span class="req">必須</span></label>
                <input type="email" id="fMail" name="email" placeholder="例：taro@example.ac.jp" autocomplete="email" inputmode="email">
                <div class="err" id="eMail">メールアドレスの形式が正しくありません。</div>
            </div>

            <div class="consent">
                <label class="check" for="fAgree">
                    <input type="checkbox" id="fAgree">
                    <span class="box"><svg width="10" height="8" viewBox="0 0 10 8" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 4l2.6 2.6L9 1.2"/></svg></span>
                    <span class="check-text"><a href="../policy/">利用許諾条項</a> およびプライバシーポリシーを確認し、同意します。</span>
                </label>
            </div>

            <div class="dl-actions">
                <p class="privacy">ご入力いただいた情報は、利用状況の把握とお問い合わせ対応にのみ使用します。このサイトは reCAPTCHA により保護されており、Google の<a href="https://policies.google.com/privacy" rel="noopener noreferrer" target="_blank">プライバシーポリシー</a>と<a href="https://policies.google.com/terms" rel="noopener noreferrer" target="_blank">利用規約</a>が適用されます。</p>
                <div class="err" id="eCaptcha">ダウンロードを開始できませんでした。しばらくしてから再試行してください。</div>
                <button type="submit" class="btn btn-primary" id="submitBtn" disabled>
                    <svg width="13" height="14" viewBox="0 0 13 14" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6.5 1v8M3.2 6l3.3 3.3L9.8 6M1.5 12.5h10"/></svg>
                    同意してダウンロード
                </button>
            </div>
        </form>

        <div class="dl-body" id="dlProgress" hidden>
            <div class="p-top">
                <div class="p-pct"><span id="pPct">0</span><em>%</em></div>
                <div class="p-phase"><span class="pulse"></span><span id="pPhase">転送中</span></div>
            </div>
            <div class="p-bar"><div class="p-fill" id="pFill"></div></div>
            <dl class="p-stats">
                <div><dt>転送速度</dt><dd id="pSpeed">—</dd></div>
                <div><dt>残り時間</dt><dd id="pEta">—</dd></div>
                <div><dt>受信済み</dt><dd id="pRecv">0 MB</dd></div>
            </dl>
            <ol class="p-steps" id="pSteps">
                <li data-step="connect"><span class="dot"><svg width="8" height="6" viewBox="0 0 10 8" fill="none" stroke="#fff" stroke-width="1.8"><path d="M1 4l2.6 2.6L9 1.2"/></svg></span>接続を確立</li>
                <li data-step="transfer"><span class="dot"><svg width="8" height="6" viewBox="0 0 10 8" fill="none" stroke="#fff" stroke-width="1.8"><path d="M1 4l2.6 2.6L9 1.2"/></svg></span>データを転送</li>
                <li data-step="verify"><span class="dot"><svg width="8" height="6" viewBox="0 0 10 8" fill="none" stroke="#fff" stroke-width="1.8"><path d="M1 4l2.6 2.6L9 1.2"/></svg></span>SHA-256 を検証</li>
            </ol>
            <div class="p-foot">
                <span class="p-hint">画面を閉じてもダウンロードは継続します。</span>
                <button type="button" class="link-btn" id="pCancel">キャンセル</button>
            </div>
        </div>

        <div class="dl-body" id="dlDone" hidden>
            <div class="done">
                <div class="done-icon">
                    <svg width="20" height="16" viewBox="0 0 20 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 8.4l6 6L19 1.4"/></svg>
                </div>
                <h3>ダウンロードが完了しました</h3>
                <p>ご利用の際は、論文等での引用と出典の明記をお願いします。</p>
                <dl>
                    <dt>ファイル</dt><dd id="dName">—</dd>
                    <dt>容量</dt><dd id="dSize">—</dd>
                    <dt>所要時間</dt><dd id="dTime">—</dd>
                    <dt>SHA-256</dt><dd id="dHash">—</dd>
                </dl>
                <div class="done-actions">
                    <button type="button" class="btn btn-ghost" id="dBrowse">一覧に戻る</button>
                    <button type="button" class="btn btn-primary" id="dAgain">別の成果物を探す</button>
                </div>
            </div>
        </div>
    </div>
</div>

<div class="tray" id="tray" role="status" aria-live="polite">
    <div class="tray-top">
        <div>
            <div class="tray-name" id="trayName">—</div>
            <div class="tray-sub" id="traySub">0% ・ 転送中</div>
        </div>
        <button type="button" class="tray-x" id="trayClose" aria-label="ダウンロードを中止">
            <svg width="10" height="10" viewBox="0 0 14 14" stroke="currentColor" stroke-width="1.5"><path d="M2 2l10 10M12 2L2 12"/></svg>
        </button>
    </div>
    <div class="tray-bar"><div class="tray-fill" id="trayFill"></div></div>
    <div class="tray-foot">
        <span id="trayMeta">—</span>
        <button type="button" class="tray-btn" id="trayOpen">詳細を表示</button>
    </div>
</div>

<script data-pagespeed-no-defer>window.__FUGAKU_RECAPTCHA__=<?= json_encode(['siteKey' => $fugakuRecaptchaSiteKey, 'action' => $fugakuRecaptchaAction, 'integration' => 'v3_execute'], JSON_UNESCAPED_UNICODE) ?>;</script>
<?php if ($fugakuRecaptchaSiteKey !== ''): ?>
<script src="https://www.google.com/recaptcha/api.js?render=<?= htmlspecialchars($fugakuRecaptchaSiteKey, ENT_QUOTES, 'UTF-8') ?>" async defer data-pagespeed-no-defer data-recaptcha-v3="1"></script>
<?php endif; ?>
<script src="fugaku.js?v=20251211-5" data-pagespeed-no-defer></script>
</body>
</html>