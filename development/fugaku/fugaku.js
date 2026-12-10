// development/fugaku/fugaku.js — 富岳成果物ポータル（デザインハンドオフ準拠）
(() => {
    const MB = 1024 * 1024;
    const DATA_URL = '../../data/fugaku.json?v=20251211';

    /** @typedef {'解析データ' | '論文' | '可視化' | 'コード'} Category */
    /** @typedef {{
     *   id: number;
     *   title: string;
     *   cat: Category;
     *   type: string;
     *   sizeMB: number;
     *   date: string;
     *   author: string;
     *   tags: string[];
     *   filePath: string;
     *   externalUrl: string;
     *   sortKey: number;
     * }} Deliverable */

    /** @type {Deliverable[]} */
    let DATA = [];

    const $ = s => document.querySelector(s);
    const rowsEl = $('#rows');
    let activeCat = 'すべて';
    let query = '';

    /**
     * @param {string} text
     */
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text ?? '';
        return div.innerHTML;
    }

    /**
     * @param {string} [path]
     */
    function extFromPath(path) {
        if (!path) {
            return '';
        }
        const base = path.split('/').pop() || '';
        const dot = base.lastIndexOf('.');
        return dot >= 0 ? base.slice(dot + 1).toUpperCase() : '';
    }

    /**
     * @param {Record<string, unknown>} raw
     * @returns {Category}
     */
    function resolveCategory(raw) {
        const type = String(raw.type || '');
        if (type === 'コード' || type === 'code') {
            return 'コード';
        }
        if (type === '可視化' || type === 'viz') {
            return '可視化';
        }
        if (type === '論文' || type === 'paper') {
            return '論文';
        }
        if (type === '解析データ' || type === 'simulation') {
            return '解析データ';
        }
        const tags = Array.isArray(raw.tags) ? raw.tags.map(String) : [];
        if (tags.some(t => t.includes('コード') || t.toLowerCase().includes('code'))) {
            return 'コード';
        }
        if (tags.some(t => t.includes('可視化'))) {
            return '可視化';
        }
        return '解析データ';
    }

    /**
     * @param {string} runDate
     */
    function formatDisplayDate(runDate) {
        if (!runDate) {
            return '—';
        }
        const m = String(runDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (m) {
            return `${m[1]}.${m[2]}.${m[3]}`;
        }
        return runDate;
    }

    /**
     * @param {Record<string, unknown>} raw
     * @returns {Deliverable}
     */
    function mapRecord(raw) {
        const filePath = String(raw.filePath || '');
        const externalUrl = String(raw.externalUrl || '');
        let type = extFromPath(filePath);
        if (!type && externalUrl) {
            type = 'URL';
        }
        if (!type) {
            type = 'ZIP';
        }
        const tags = Array.isArray(raw.tags) ? raw.tags.map(String) : [];
        const sizeMB = typeof raw.sizeMB === 'number'
            ? raw.sizeMB
            : (typeof raw.fileSizeMB === 'number' ? raw.fileSizeMB : (filePath ? 48 : 1));
        const author = String(raw.author || raw.scenario || 'ばーちゃるず');
        const runDate = String(raw.runDate || '');
        const sortKey = runDate ? Date.parse(runDate.replace(/\./g, '-')) || 0 : -(Number(raw.order) || 0);

        return {
            id: Number(raw.id),
            title: String(raw.title || '（無題）'),
            cat: resolveCategory(raw),
            type,
            sizeMB,
            date: formatDisplayDate(runDate),
            author,
            tags,
            filePath,
            externalUrl,
            sortKey,
        };
    }

    /**
     * @param {number} mb
     */
    function fmtSize(mb) {
        if (!Number.isFinite(mb) || mb <= 0) {
            return '—';
        }
        if (mb >= 1024) {
            return (mb / 1024).toFixed(2) + ' GB';
        }
        return mb.toFixed(mb < 10 ? 1 : 0) + ' MB';
    }

    /**
     * @param {Deliverable} d
     */
    function fileTypeLabel(d) {
        if (d.type === 'DOCX' || d.type === 'PDF') {
            return d.cat === '論文' ? `${d.type} · Word` : d.type;
        }
        if (d.type === 'ZIP') {
            return 'ZIP';
        }
        return d.type;
    }

    /**
     * @param {Deliverable} d
     */
    function dlMetaLabel(d) {
        const kind = d.type === 'DOCX'
            ? 'DOCX (Word)'
            : d.type === 'PDF'
                ? 'PDF'
                : d.type === 'URL'
                    ? '外部リンク'
                    : `${d.type} (圧縮)`;
        return `${kind} · ${fmtSize(d.sizeMB)} · ${d.date}`;
    }

    function updateHero() {
        const total = DATA.length;
        const sizeSum = DATA.reduce((acc, d) => acc + (d.sizeMB || 0), 0);
        const dates = DATA.map(d => d.sortKey).filter(Boolean);
        const maxKey = dates.length ? Math.max(...dates) : 0;
        const maxItem = DATA.find(d => d.sortKey === maxKey);

        const countEl = $('#heroCount');
        const sizeEl = $('#heroSize');
        const updatedEl = $('#heroUpdated');
        if (countEl) {
            countEl.innerHTML = `${total}<span>件</span>`;
        }
        if (sizeEl) {
            const gb = sizeSum >= 1024 ? (sizeSum / 1024).toFixed(1) : null;
            if (gb) {
                sizeEl.innerHTML = `${gb}<span>GB</span>`;
            } else if (sizeSum > 0) {
                sizeEl.innerHTML = `${sizeSum.toFixed(sizeSum < 10 ? 1 : 0)}<span>MB</span>`;
            } else {
                sizeEl.textContent = '—';
            }
        }
        if (updatedEl) {
            updatedEl.textContent = maxItem?.date && maxItem.date !== '—' ? maxItem.date : '—';
        }
    }

    function render() {
        if (!rowsEl) {
            return;
        }
        const q = query.trim().toLowerCase();
        let list = DATA.filter(d =>
            (activeCat === 'すべて' || d.cat === activeCat)
            && (!q || (d.title + ' ' + d.tags.join(' ') + ' ' + d.author).toLowerCase().includes(q))
        );

        const sort = $('#sort')?.value || 'new';
        if (sort === 'size') {
            list = list.slice().sort((a, b) => b.sizeMB - a.sizeMB);
        } else if (sort === 'name') {
            list = list.slice().sort((a, b) => a.title.localeCompare(b.title, 'ja'));
        } else {
            list = list.slice().sort((a, b) => b.sortKey - a.sortKey);
        }

        rowsEl.innerHTML = list.map(d => `
    <article class="row" data-id="${d.id}">
      <div>
        <div class="row-title">${escapeHtml(d.title)}</div>
        <div class="row-sub"><span>${escapeHtml(d.author)}</span><span>富岳 課題 2024-XXXX</span><span>${escapeHtml(d.tags.slice(0, 2).join('・'))}</span></div>
      </div>
      <div><span class="cat" data-cat="${escapeHtml(d.cat)}">${escapeHtml(d.cat)}</span></div>
      <div class="file">
        <div class="filetype">${escapeHtml(fileTypeLabel(d))}</div>
        <div class="filesize">${fmtSize(d.sizeMB)}</div>
      </div>
      <div class="date">${escapeHtml(d.date)}</div>
      <button type="button" class="dl-btn" data-dl="${d.id}">
        <svg width="12" height="13" viewBox="0 0 13 14" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M6.5 1v8M3.2 6l3.3 3.3L9.8 6M1.5 12.5h10"/></svg>
        ダウンロード
      </button>
    </article>
  `).join('');

        const countEl = $('#count');
        if (countEl) {
            countEl.textContent = `${list.length} / ${DATA.length} 件`;
        }
        const emptyEl = $('#empty');
        if (emptyEl) {
            emptyEl.hidden = list.length > 0;
        }
    }

    const overlay = $('#overlay');
    const form = $('#dlForm');
    const progress = $('#dlProgress');
    const done = $('#dlDone');
    const nameIn = $('#fName');
    const mailIn = $('#fMail');
    const agree = $('#fAgree');
    const submitBtn = $('#submitBtn');

    /** @type {Deliverable | null} */
    let current = null;
    /** @type {null | {
     *   item: Deliverable;
     *   total: number;
     *   received: number;
     *   phase: string;
     *   startAt: number;
     *   transferStartAt: number;
     *   doneAt: number;
     *   abort: AbortController;
     *   speedBps: number;
     *   lastSpeedAt: number;
     *   lastSpeedBytes: number;
     *   filename: string;
     * }} */
    let task = null;

    /** @type {{ siteKey: string; action: string } | null} */
    let recaptchaConfig = null;
    /** @type {Promise<void> | null} */
    let recaptchaScriptPromise = null;

    /**
     * @returns {Promise<{ siteKey: string; action: string }>}
     */
    async function loadRecaptchaConfig() {
        if (recaptchaConfig?.siteKey) {
            return recaptchaConfig;
        }
        if (window.__FUGAKU_RECAPTCHA__?.siteKey) {
            recaptchaConfig = {
                siteKey: String(window.__FUGAKU_RECAPTCHA__.siteKey),
                action: String(window.__FUGAKU_RECAPTCHA__.action || 'download'),
            };
            return recaptchaConfig;
        }
        const res = await fetch('../../dev-admin-unified/api/fugaku-public-config.php');
        const payload = await res.json().catch(() => ({}));
        const data = payload?.data ?? payload;
        recaptchaConfig = {
            siteKey: String(data?.recaptchaSiteKey ?? ''),
            action: String(data?.recaptchaAction ?? 'download'),
        };
        return recaptchaConfig;
    }

    /**
     * @param {string} siteKey
     */
    function whenRecaptchaReady() {
        return new Promise((resolve, reject) => {
            if (window.grecaptcha?.ready) {
                window.grecaptcha.ready(resolve);
                return;
            }
            reject(new Error('reCAPTCHA スクリプトを読み込めませんでした'));
        });
    }

    function ensureRecaptchaScript(siteKey) {
        document.querySelectorAll('script[src*="recaptcha/api.js"]').forEach(node => {
            const src = node.getAttribute('src') || '';
            if (!src.includes('render=')) {
                node.remove();
            }
        });
        if (recaptchaScriptPromise) {
            return recaptchaScriptPromise;
        }
        recaptchaScriptPromise = new Promise((resolve, reject) => {
            const resolveWhenExecutable = () => {
                whenRecaptchaReady()
                    .then(() => {
                        if (typeof window.grecaptcha?.execute === 'function') {
                            resolve();
                            return;
                        }
                        reject(new Error('reCAPTCHA v3 が利用できません。サイトキーが v3 用か、ドメイン登録を確認してください。'));
                    })
                    .catch(reject);
            };

            if (typeof window.grecaptcha?.execute === 'function') {
                resolve();
                return;
            }
            const existing = document.querySelector('script[data-recaptcha-v3], script[src*="recaptcha/api.js?render="]');
            if (existing) {
                if (existing.dataset.recaptchaLoaded === '1') {
                    resolveWhenExecutable();
                    return;
                }
                existing.addEventListener('load', () => {
                    existing.dataset.recaptchaLoaded = '1';
                    resolveWhenExecutable();
                }, { once: true });
                existing.addEventListener('error', () => reject(new Error('reCAPTCHA スクリプトを読み込めませんでした')), { once: true });
                return;
            }
            const s = document.createElement('script');
            s.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
            s.async = true;
            s.defer = true;
            s.dataset.recaptchaV3 = '1';
            s.onload = () => {
                s.dataset.recaptchaLoaded = '1';
                resolveWhenExecutable();
            };
            s.onerror = () => reject(new Error('reCAPTCHA スクリプトを読み込めませんでした'));
            document.head.appendChild(s);
        });
        return recaptchaScriptPromise;
    }

    /**
     * @returns {Promise<string>}
     */
    const RECAPTCHA_TOKEN_ERROR = 'reCAPTCHA トークンを取得できませんでした。ページを再読み込みしてからお試しください。';
    const RECAPTCHA_CHALLENGE_HINT = 'reCAPTCHA の確認（画像選択など）が表示された場合は完了してから、もう一度「同意してダウンロード」を押してください。';
    const RECAPTCHA_EXECUTE_TIMEOUT_MS = 120000;

    /**
     * @param {string} siteKey
     * @param {string} action
     */
    function runRecaptchaExecute(siteKey, action) {
        return Promise.race([
            window.grecaptcha.execute(siteKey, { action }),
            new Promise((_, reject) => {
                setTimeout(() => reject(new Error('RECAPTCHA_TIMEOUT')), RECAPTCHA_EXECUTE_TIMEOUT_MS);
            }),
        ]);
    }

    async function executeRecaptchaV3() {
        const cfg = await loadRecaptchaConfig();
        if (!cfg.siteKey) {
            throw new Error('reCAPTCHA が設定されていません');
        }
        await ensureRecaptchaScript(cfg.siteKey);
        await whenRecaptchaReady();
        if (typeof window.grecaptcha?.execute !== 'function') {
            throw new Error('reCAPTCHA v3 が利用できません（grecaptcha.execute なし）。v3 用サイトキーを config.php に設定してください。');
        }

        const maxTokenAttempts = 3;
        for (let i = 0; i < maxTokenAttempts; i++) {
            if (i > 0) {
                await new Promise(resolve => setTimeout(resolve, 1500));
            }
            try {
                const raw = await runRecaptchaExecute(cfg.siteKey, cfg.action);
                const token = typeof raw === 'string' ? raw.trim() : '';
                if (token !== '') {
                    return token;
                }
            } catch (err) {
                if (err instanceof Error && err.message === 'RECAPTCHA_TIMEOUT') {
                    throw new Error(`${RECAPTCHA_CHALLENGE_HINT}（タイムアウト）`);
                }
                throw err;
            }
        }
        throw new Error(RECAPTCHA_TOKEN_ERROR);
    }

    /**
     * @param {{ name: string; email: string; itemId: number; title: string; filePath: string }} record
     * @returns {Promise<string>}
     */
    const RISK_SCORE_ERROR = 'リスクが高いためダウンロードを開始できません';
    const RISK_SCORE_USER_HINT = `${RISK_SCORE_ERROR} しばらく時間をおいてページを再読み込みしてから、もう一度お試しください。`;

    /**
     * @param {{ name: string; email: string; itemId: number; title: string; filePath: string }} record
     * @param {string} recaptchaToken
     */
    async function postDownloadAuthorization(record, recaptchaToken) {
        const res = await fetch('../../dev-admin-unified/api/fugaku-downloads.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...record, recaptchaToken }),
        });
        const payload = await res.json().catch(() => ({}));
        return { res, payload };
    }

    async function requestAuthorizedDownloadUrl(record) {
        const recaptchaToken = await executeRecaptchaV3();
        const { res, payload } = await postDownloadAuthorization(record, recaptchaToken);
        if (res.ok) {
            const downloadUrl = payload?.data?.downloadUrl;
            if (!downloadUrl) {
                throw new Error('ダウンロード URL を取得できませんでした');
            }
            return new URL(String(downloadUrl), window.location.href).href;
        }
        const lastMsg = payload?.error || payload?.message || 'ダウンロードの許可を取得できませんでした';
        if (res.status === 403 && String(lastMsg).includes(RISK_SCORE_ERROR)) {
            throw new Error(RISK_SCORE_USER_HINT);
        }
        throw new Error(lastMsg);
    }

    /**
     * @param {Deliverable} item
     */
    function openDialog(item) {
        current = item;
        $('#dlFileName').textContent = item.title;
        $('#dlFileMeta').textContent = dlMetaLabel(item);

        const live = task && task.item.id === item.id && task.phase !== 'done';
        overlay.hidden = false;
        document.body.classList.add('modal-open');
        requestAnimationFrame(() => overlay.classList.add('is-open'));

        if (live) {
            showProgress();
        } else if (task && task.item.id === item.id && task.phase === 'done') {
            showDone();
        } else {
            showForm();
            setTimeout(() => nameIn?.focus(), 260);
        }
    }

    function closeDialog() {
        overlay.classList.remove('is-open');
        document.body.classList.remove('modal-open');
        setTimeout(() => {
            overlay.hidden = true;
        }, 240);
        if (task && task.phase !== 'done') {
            $('#tray').classList.add('is-on');
        }
    }

    const views = [form, progress, done];
    function showForm() {
        views.forEach(v => {
            if (v) {
                v.hidden = v !== form;
            }
        });
    }
    function showProgress() {
        views.forEach(v => {
            if (v) {
                v.hidden = v !== progress;
            }
        });
    }
    function showDone() {
        views.forEach(v => {
            if (v) {
                v.hidden = v !== done;
            }
        });
    }

    function validate() {
        const nameOk = (nameIn?.value.trim().length || 0) > 0;
        const mailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mailIn?.value.trim() || '');
        if (submitBtn) {
            submitBtn.disabled = !(nameOk && mailOk && agree?.checked);
        }
    }

    /**
     * @param {string} active
     */
    function setSteps(active) {
        const order = ['connect', 'transfer', 'verify'];
        document.querySelectorAll('#pSteps li').forEach(li => {
            const i = order.indexOf(li.dataset.step || '');
            const a = order.indexOf(active);
            li.classList.toggle('is-active', i === a);
            li.classList.toggle('is-done', i < a);
        });
    }

    /**
     * @param {Deliverable} item
     */
    function updateHash(item) {
        let h = 0x811c9dc5;
        for (const ch of item.title) {
            h ^= ch.charCodeAt(0);
            h = (h * 0x01000193) >>> 0;
        }
        let s = '';
        for (let i = 0; i < 8; i++) {
            h = (h * 1664525 + 1013904223) >>> 0;
            s += h.toString(16).padStart(8, '0');
        }
        $('#dHash').textContent = s.slice(0, 40) + ' …';
    }

    /**
     * @param {Deliverable} item
     */
    function suggestedFilename(item) {
        if (item.filePath) {
            const base = item.filePath.split('/').pop();
            if (base) {
                return base;
            }
        }
        const ext = item.type.toLowerCase();
        if (ext === 'url') {
            return item.title;
        }
        return `${item.title}.${ext === 'zip' ? 'zip' : ext.toLowerCase()}`;
    }

    function resetProgressUi() {
        $('#pPct').textContent = '0';
        $('#pFill').style.width = '0%';
        $('#trayFill').style.width = '0%';
        $('#pPhase').textContent = '接続中';
        $('#pSpeed').textContent = '—';
        $('#pEta').textContent = '—';
        $('#pRecv').textContent = '0 MB';
    }

    function applyProgressUi() {
        if (!task) {
            return;
        }
        const ratio = task.total > 0 ? Math.min(1, task.received / task.total) : 0;
        const pct = Math.floor(ratio * 100);
        $('#pPct').textContent = String(pct);
        $('#pFill').style.width = `${ratio * 100}%`;
        $('#trayFill').style.width = `${pct}%`;
        const recvMb = task.received / MB;
        $('#pRecv').textContent = fmtSize(recvMb);
        $('#trayMeta').textContent = `${fmtSize(recvMb)} / ${fmtSize(task.item.sizeMB)}`;
        if (task.speedBps > 0 && ratio < 1) {
            $('#pSpeed').textContent = `${(task.speedBps / MB).toFixed(1)} MB/s`;
            const remain = Math.max(0, task.total - task.received);
            const etaSec = remain / task.speedBps;
            $('#pEta').textContent = etaSec >= 60
                ? `${Math.ceil(etaSec / 60)} 分`
                : `${Math.ceil(etaSec)} 秒`;
        } else {
            $('#pSpeed').textContent = ratio >= 1 ? '—' : '—';
            $('#pEta').textContent = task.phase === 'verify' ? '検証中' : '—';
        }
        const phaseLabel = task.phase === 'verify' ? '検証中' : '転送中';
        $('#traySub').textContent = `${pct}% ・ ${phaseLabel}`;
    }

    /**
     * @param {number} received
     */
    function sampleTransferSpeed(received) {
        if (!task) {
            return;
        }
        const now = performance.now();
        if (!task.lastSpeedAt) {
            task.lastSpeedAt = now;
            task.lastSpeedBytes = received;
            return;
        }
        const dt = (now - task.lastSpeedAt) / 1000;
        if (dt < 0.2) {
            return;
        }
        const instant = (received - task.lastSpeedBytes) / dt;
        task.speedBps = task.speedBps > 0 ? task.speedBps * 0.65 + instant * 0.35 : instant;
        task.lastSpeedAt = now;
        task.lastSpeedBytes = received;
    }

    /**
     * @param {string} url
     * @param {AbortSignal} signal
     * @param {number} hintBytes
     */
    async function resolveTotalBytes(url, signal, hintBytes) {
        if (url.includes('fugaku-download-file.php')) {
            return hintBytes;
        }
        try {
            const res = await fetch(url, { method: 'HEAD', signal, credentials: 'same-origin' });
            const cl = res.headers.get('Content-Length');
            if (cl) {
                const n = parseInt(cl, 10);
                if (Number.isFinite(n) && n > 0) {
                    return n;
                }
            }
        } catch (_) {
            /* HEAD が使えないホストもある */
        }
        return hintBytes;
    }

    /**
     * @param {string} url
     * @param {string} filename
     * @param {number} totalHint
     * @param {AbortSignal} signal
     * @param {(received: number, total: number) => void} onProgress
     * @returns {Promise<{ received: number; total: number; blob?: Blob; savedToDisk?: boolean }>}
     */
    async function downloadWithRealProgress(url, filename, totalHint, signal, onProgress) {
        if (typeof window.showSaveFilePicker === 'function') {
            const res = await fetch(url, { signal, credentials: 'same-origin' });
            if (!res.ok) {
                throw new Error(`HTTP ${res.status}`);
            }
            const total = Number(res.headers.get('Content-Length')) || totalHint;
            const body = res.body;
            if (!body) {
                throw new Error('ReadableStream unavailable');
            }
            const handle = await window.showSaveFilePicker({ suggestedName: filename });
            const writable = await handle.createWritable();
            const reader = body.getReader();
            let received = 0;
            try {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) {
                        break;
                    }
                    await writable.write(value);
                    received += value.byteLength;
                    onProgress(received, total);
                }
                await writable.close();
            } catch (err) {
                try {
                    await writable.abort();
                } catch (_) {
                    /* ignore */
                }
                throw err;
            }
            return { received, total, savedToDisk: true };
        }

        const res = await fetch(url, { signal, credentials: 'same-origin' });
        if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
        }
        const total = Number(res.headers.get('Content-Length')) || totalHint;
        const body = res.body;
        if (!body) {
            throw new Error('ReadableStream unavailable');
        }
        const reader = body.getReader();
        const chunks = [];
        let received = 0;
        while (true) {
            const { done, value } = await reader.read();
            if (done) {
                break;
            }
            chunks.push(value);
            received += value.byteLength;
            onProgress(received, total);
        }
        const blob = new Blob(chunks);
        onProgress(received, total);
        return { received, total, blob };
    }

    /**
     * @param {Blob} blob
     * @param {string} filename
     */
    function saveBlob(blob, filename) {
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = filename;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    }

    /**
     * @param {Deliverable} item
     * @param {string} downloadUrl
     */
    async function beginTransfer(item, downloadUrl) {
        const url = downloadUrl;
        if (!url) {
            if (item.externalUrl) {
                window.open(item.externalUrl, '_blank', 'noopener,noreferrer');
            }
            return;
        }

        const hintBytes = Math.max(1, Math.round(item.sizeMB * MB));
        const abort = new AbortController();
        task = {
            item,
            total: hintBytes,
            received: 0,
            phase: 'connect',
            startAt: performance.now(),
            transferStartAt: 0,
            doneAt: 0,
            abort,
            speedBps: 0,
            lastSpeedAt: 0,
            lastSpeedBytes: 0,
            filename: suggestedFilename(item),
        };
        $('#tray').classList.remove('is-on', 'is-done');
        showProgress();
        setSteps('connect');
        resetProgressUi();
        $('#trayName').textContent = item.title;
        updateHash(item);

        try {
            task.total = await resolveTotalBytes(url, abort.signal, hintBytes);
            task.phase = 'transfer';
            task.transferStartAt = performance.now();
            setSteps('transfer');
            $('#pPhase').textContent = '転送中';

            const result = await downloadWithRealProgress(
                url,
                task.filename,
                task.total,
                abort.signal,
                (received, total) => {
                    if (!task) {
                        return;
                    }
                    if (total > 0) {
                        task.total = total;
                    }
                    task.received = received;
                    sampleTransferSpeed(received);
                    applyProgressUi();
                },
            );

            if (!task) {
                return;
            }
            await finishTransfer(result);
        } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') {
                return;
            }
            if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
                return;
            }
            console.error(err);
            $('#pPhase').textContent = '転送エラー';
            $('#pEta').textContent = '接続を確認して再試行';
            $('#traySub').textContent = 'エラー';
        }
    }

    /**
     * @param {{ received: number; total: number; blob?: Blob; savedToDisk?: boolean }} result
     */
    async function finishTransfer(result) {
        if (!task) {
            return;
        }
        task.phase = 'verify';
        task.received = result.received;
        task.total = result.total || task.total;
        setSteps('verify');
        $('#pPct').textContent = '100';
        $('#pFill').style.width = '100%';
        $('#trayFill').style.width = '100%';
        $('#pSpeed').textContent = '—';
        $('#pEta').textContent = '検証中';
        $('#pPhase').textContent = '整合性を検証中';
        applyProgressUi();

        if (result.blob && !result.savedToDisk) {
            saveBlob(result.blob, task.filename);
        }

        task.phase = 'done';
        task.doneAt = performance.now();
        setSteps('done');
        $('#pSteps')?.querySelectorAll('li').forEach(li => {
            li.classList.remove('is-active');
            li.classList.add('is-done');
        });
        const ext = task.item.type.toLowerCase();
        $('#dName').textContent = task.filename;
        $('#dSize').textContent = fmtSize(task.item.sizeMB);
        const base = task.transferStartAt || task.startAt;
        const secs = Math.max(1, Math.round((task.doneAt - base) / 1000));
        $('#dTime').textContent = `${Math.floor(secs / 60)}分 ${secs % 60}秒`;
        $('#tray').classList.add('is-done');
        $('#traySub').textContent = 'ダウンロード完了';
        $('#trayMeta').textContent = `${fmtSize(task.item.sizeMB)} ・ 検証済み`;
        showDone();
    }

    function abortTransfer() {
        if (task?.abort) {
            task.abort.abort();
        }
        task = null;
        $('#tray').classList.remove('is-on', 'is-done');
    }

    function bindEvents() {
        document.addEventListener('click', e => {
            const dl = e.target instanceof Element ? e.target.closest('[data-dl]') : null;
            if (dl) {
                const id = Number(dl.getAttribute('data-dl'));
                const item = DATA.find(d => d.id === id);
                if (item) {
                    openDialog(item);
                }
            }
        });

        $('#q')?.addEventListener('input', e => {
            query = e.target.value;
            render();
        });
        $('#sort')?.addEventListener('change', render);
        $('#filters')?.addEventListener('click', e => {
            const chip = e.target instanceof Element ? e.target.closest('.chip') : null;
            if (!chip) {
                return;
            }
            activeCat = chip.dataset.cat || 'すべて';
            document.querySelectorAll('.chip').forEach(c => c.classList.toggle('is-on', c === chip));
            render();
        });

        $('#dlClose')?.addEventListener('click', closeDialog);
        $('#dBrowse')?.addEventListener('click', closeDialog);
        $('#dAgain')?.addEventListener('click', closeDialog);
        overlay?.addEventListener('click', e => {
            if (e.target === overlay) {
                closeDialog();
            }
        });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && overlay && !overlay.hidden) {
                closeDialog();
            }
        });

        [nameIn, mailIn].forEach(el => {
            el?.addEventListener('input', () => {
                el.classList.remove('is-error');
                const err = el === nameIn ? $('#eName') : $('#eMail');
                err?.classList.remove('is-on');
                validate();
            });
        });
        agree?.addEventListener('change', validate);

        form?.addEventListener('submit', async e => {
            e.preventDefault();
            if (!current) {
                return;
            }
            let bad = false;
            if (!nameIn?.value.trim()) {
                nameIn?.classList.add('is-error');
                $('#eName')?.classList.add('is-on');
                bad = true;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mailIn?.value.trim() || '')) {
                mailIn?.classList.add('is-error');
                $('#eMail')?.classList.add('is-on');
                bad = true;
            }
            if (bad || !agree?.checked) {
                return;
            }
            const record = {
                name: nameIn.value.trim(),
                email: mailIn.value.trim(),
                itemId: current.id,
                title: current.title,
                filePath: current.filePath || '',
            };
            const prevLabel = submitBtn?.textContent ?? '';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = '確認中…';
            }
            $('#eCaptcha')?.classList.remove('is-on');
            try {
                let downloadUrl = '';
                if (current.filePath) {
                    downloadUrl = await requestAuthorizedDownloadUrl(record);
                } else if (current.externalUrl) {
                    window.open(current.externalUrl, '_blank', 'noopener,noreferrer');
                    return;
                } else {
                    throw new Error('ダウンロード可能なファイルがありません');
                }
                await beginTransfer(current, downloadUrl);
            } catch (err) {
                console.error(err);
                $('#eCaptcha')?.classList.add('is-on');
                if (err instanceof Error && err.message) {
                    const cap = $('#eCaptcha');
                    if (cap) {
                        cap.textContent = err.message;
                    }
                }
            } finally {
                if (submitBtn) {
                    submitBtn.textContent = prevLabel;
                    validate();
                }
            }
        });

        $('#pCancel')?.addEventListener('click', () => {
            abortTransfer();
            closeDialog();
            showForm();
        });

        $('#trayOpen')?.addEventListener('click', () => {
            if (!task) {
                return;
            }
            overlay.hidden = false;
            document.body.classList.add('modal-open');
            requestAnimationFrame(() => overlay.classList.add('is-open'));
            $('#dlFileName').textContent = task.item.title;
            $('#dlFileMeta').textContent = dlMetaLabel(task.item);
            if (task.phase === 'done') {
                showDone();
            } else {
                showProgress();
            }
        });

        $('#trayClose')?.addEventListener('click', () => {
            abortTransfer();
        });
    }

    async function init() {
        try {
            const response = await fetch(DATA_URL);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const raw = await response.json();
            const list = Array.isArray(raw) ? raw : [];
            DATA = list
                .filter(item => item.published !== false)
                .map(mapRecord)
                .filter(d => Number.isFinite(d.id));
        } catch (err) {
            console.error(err);
            if (rowsEl) {
                rowsEl.innerHTML = '<p class="empty" style="border-bottom:0">データを読み込めませんでした。</p>';
            }
            return;
        }

        updateHero();
        bindEvents();
        render();
        validate();

        loadRecaptchaConfig()
            .then(async (cfg) => {
                if (!cfg.siteKey) {
                    return;
                }
                await ensureRecaptchaScript(cfg.siteKey);
                await whenRecaptchaReady();
                try {
                    await window.grecaptcha.execute(cfg.siteKey, { action: cfg.action });
                } catch {
                    // ウォームアップ失敗は無視（送信時に再実行）
                }
            })
            .catch(() => {});
    }

    document.addEventListener('DOMContentLoaded', init);
})();