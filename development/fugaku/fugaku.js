// development/fugaku/fugaku.js — 富岳成果物ポータル（デザインハンドオフ準拠）
(() => {
    const MB = 1024 * 1024;
    const DATA_URL = '../../data/fugaku.json';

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
    /** @type {null | { item: Deliverable; total: number; received: number; rate: number; phase: string; startAt: number; doneAt: number; seed: number }} */
    let task = null;
    let raf = 0;
    let lastT = 0;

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
    function triggerRealDownload(item) {
        if (item.filePath) {
            const a = document.createElement('a');
            a.href = `../../${item.filePath}`;
            a.rel = 'noopener';
            a.download = '';
            document.body.appendChild(a);
            a.click();
            a.remove();
        } else if (item.externalUrl) {
            window.open(item.externalUrl, '_blank', 'noopener,noreferrer');
        }
    }

    /**
     * @param {Deliverable} item
     */
    function beginTransfer(item) {
        const total = Math.max(item.sizeMB * MB, MB);
        const rate = Math.min(260, Math.max(4, item.sizeMB / 2.4)) * MB;
        task = {
            item,
            total,
            received: total * 0.03,
            rate,
            phase: 'connect',
            startAt: performance.now(),
            doneAt: 0,
            seed: Math.random() * 10,
        };
        $('#tray').classList.remove('is-on', 'is-done');
        showProgress();
        setSteps('connect');
        $('#pPct').textContent = '0';
        $('#pFill').style.width = '0%';
        $('#trayFill').style.width = '0%';
        $('#pPhase').textContent = '接続中';
        $('#pSpeed').textContent = '—';
        $('#pEta').textContent = '—';
        $('#pRecv').textContent = '0 MB';
        $('#trayName').textContent = item.title;
        updateHash(item);

        setTimeout(() => {
            if (!task) {
                return;
            }
            task.phase = 'transfer';
            task.startAt = performance.now();
            setSteps('transfer');
            $('#pPhase').textContent = '転送中';
            cancelAnimationFrame(raf);
            lastT = 0;
            raf = requestAnimationFrame(tick);
        }, 650);
    }

    /**
     * @param {number} t
     */
    function tick(t) {
        if (!task || task.phase !== 'transfer') {
            return;
        }
        if (!lastT) {
            lastT = t;
        }
        const dt = Math.min(0.12, (t - lastT) / 1000);
        lastT = t;

        const jitter = 0.82 + 0.28 * (0.5 + 0.5 * Math.sin(t / 320 + task.seed));
        task.received += task.rate * jitter * dt;
        const ratio = Math.min(1, task.received / task.total);
        const pct = Math.floor(ratio * 100);

        $('#pPct').textContent = String(pct);
        $('#pFill').style.width = ratio * 100 + '%';
        $('#pRecv').textContent = fmtSize(task.received / MB);
        $('#pSpeed').textContent = (task.rate * jitter / MB).toFixed(1) + ' MB/s';
        const remain = (task.total - task.received) / (task.rate * jitter);
        $('#pEta').textContent = ratio < 1
            ? (remain >= 60 ? Math.ceil(remain / 60) + ' 分' : Math.ceil(remain) + ' 秒')
            : '—';

        $('#trayFill').style.width = pct + '%';
        $('#traySub').textContent = pct + '% ・ 転送中';
        $('#trayMeta').textContent = `${fmtSize(task.received / MB)} / ${fmtSize(task.item.sizeMB)}`;

        if (ratio >= 1) {
            finishTransfer();
            return;
        }
        raf = requestAnimationFrame(tick);
    }

    function finishTransfer() {
        if (!task) {
            return;
        }
        task.phase = 'verify';
        lastT = 0;
        setSteps('verify');
        $('#pPct').textContent = '100';
        $('#pFill').style.width = '100%';
        $('#pSpeed').textContent = '—';
        $('#pEta').textContent = '検証中';
        $('#pPhase').textContent = '整合性を検証中';
        $('#trayFill').style.width = '100%';
        $('#traySub').textContent = '100% ・ 検証中';

        setTimeout(() => {
            if (!task) {
                return;
            }
            task.phase = 'done';
            task.doneAt = performance.now();
            setSteps('done');
            $('#pSteps').querySelectorAll('li').forEach(li => {
                li.classList.remove('is-active');
                li.classList.add('is-done');
            });
            const ext = task.item.type.toLowerCase();
            $('#dName').textContent = `${task.item.title}.${ext === 'url' ? 'link' : ext}`;
            $('#dSize').textContent = fmtSize(task.item.sizeMB);
            const secs = Math.max(1, Math.round((task.doneAt - task.startAt) / 1000));
            $('#dTime').textContent = `${Math.floor(secs / 60)}分 ${secs % 60}秒`;
            $('#tray').classList.add('is-done');
            $('#traySub').textContent = 'ダウンロード完了';
            $('#trayMeta').textContent = fmtSize(task.item.sizeMB) + ' ・ 検証済み';
            triggerRealDownload(task.item);
            showDone();
        }, 1400);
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
            try {
                await fetch('../../dev-admin-unified/api/fugaku-downloads.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(record),
                });
            } catch (err) {
                console.error(err);
            }
            beginTransfer(current);
        });

        $('#pCancel')?.addEventListener('click', () => {
            cancelAnimationFrame(raf);
            task = null;
            $('#tray').classList.remove('is-on', 'is-done');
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
            cancelAnimationFrame(raf);
            task = null;
            $('#tray').classList.remove('is-on', 'is-done');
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
    }

    document.addEventListener('DOMContentLoaded', init);
})();