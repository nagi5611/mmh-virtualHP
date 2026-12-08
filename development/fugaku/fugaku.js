// development/fugaku/fugaku.js — 富岳成果物一覧
(() => {
    const TYPE_LABELS = {
        simulation: 'シミュレーション',
        paper: '論文',
    };

    /** @type {Array<Record<string, unknown>>} */
    let allItems = [];
    let activeFilter = 'all';
    let searchQuery = '';

    const listEl = document.getElementById('fugakuArchiveList');
    const searchInput = document.getElementById('fugakuSearch');
    const searchClear = document.getElementById('fugakuSearchClear');
    const searchStatus = document.getElementById('fugakuSearchStatus');
    const detailRoot = document.getElementById('fugaku-detail');

    /**
     * @param {string} text
     */
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text ?? '';
        return div.innerHTML;
    }

    /**
     * @param {Record<string, unknown>} item
     */
    function itemSearchText(item) {
        return [
            item.title,
            item.summary,
            item.scenario,
            TYPE_LABELS[item.type] || item.type,
            ...(Array.isArray(item.tags) ? item.tags : []),
        ].join(' ').toLowerCase();
    }

  /**
   * @returns {Array<Record<string, unknown>>}
   */
    function getFilteredItems() {
        const q = searchQuery.trim().toLowerCase();
        return allItems
            .filter(item => item.published !== false)
            .filter(item => activeFilter === 'all' || item.type === activeFilter)
            .filter(item => !q || itemSearchText(item).includes(q))
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }

    /**
     * @param {Record<string, unknown>} item
     */
    function renderCard(item) {
        const typeLabel = TYPE_LABELS[item.type] || String(item.type);
        const metaParts = [typeLabel];
        if (item.runDate) {
            metaParts.push(String(item.runDate));
        }
        const media = item.thumbnailPath
            ? `<div class="fugaku-card__media"><img class="fugaku-card__thumb" src="../../${escapeHtml(String(item.thumbnailPath))}" alt=""></div>`
            : '';

        return `
            <article class="fugaku-card" data-id="${item.id}">
                <button type="button" class="fugaku-card__button" data-open-detail="${item.id}">
                    ${media}
                    <div class="fugaku-card__body">
                        <p class="fugaku-card__type">${escapeHtml(typeLabel)}</p>
                        <h3 class="fugaku-card__title">${escapeHtml(String(item.title))}</h3>
                        <p class="fugaku-card__meta">${escapeHtml(metaParts.join(' · '))}</p>
                        ${item.summary ? `<p class="fugaku-card__summary">${escapeHtml(String(item.summary))}</p>` : ''}
                    </div>
                </button>
            </article>
        `;
    }

    function renderList() {
        const items = getFilteredItems();
        if (!listEl) {
            return;
        }

        if (searchStatus) {
            const total = allItems.filter(i => i.published !== false).length;
            if (searchQuery.trim() || activeFilter !== 'all') {
                searchStatus.textContent = `${items.length} 件表示（全 ${total} 件）`;
            } else {
                searchStatus.textContent = total ? `${total} 件` : '';
            }
        }

        if (items.length === 0) {
            listEl.innerHTML = '<p class="contest-archive__empty">該当する成果物はまだありません。</p>';
            return;
        }

        listEl.innerHTML = items.map(renderCard).join('');
    }

    /**
     * @param {number} id
     */
    function openDetail(id) {
        const item = allItems.find(entry => Number(entry.id) === Number(id));
        if (!item || !detailRoot) {
            return;
        }

        const titleEl = document.getElementById('fugaku-detail-title');
        const metaEl = document.getElementById('fugaku-detail-meta');
        const summaryEl = document.getElementById('fugaku-detail-summary');
        const scenarioEl = document.getElementById('fugaku-detail-scenario');
        const filesEl = document.getElementById('fugaku-detail-files');
        const thumbEl = document.getElementById('fugaku-detail-thumb');
        const thumbPlaceholder = document.getElementById('fugaku-detail-thumb-placeholder');

        if (titleEl) {
            titleEl.textContent = String(item.title ?? '');
        }
        if (metaEl) {
            const parts = [TYPE_LABELS[item.type] || item.type];
            if (item.runDate) {
                parts.push(String(item.runDate));
            }
            if (Array.isArray(item.tags) && item.tags.length) {
                parts.push(item.tags.join(', '));
            }
            metaEl.textContent = parts.join(' · ');
        }
        if (summaryEl) {
            summaryEl.textContent = item.summary ? String(item.summary) : '（概要なし）';
        }
        if (scenarioEl) {
            if (item.scenario) {
                scenarioEl.textContent = `シナリオ: ${item.scenario}`;
                scenarioEl.hidden = false;
            } else {
                scenarioEl.textContent = '';
                scenarioEl.hidden = true;
            }
        }

        if (thumbEl && thumbPlaceholder) {
            if (item.thumbnailPath) {
                thumbEl.src = `../../${item.thumbnailPath}`;
                thumbEl.alt = String(item.title ?? '');
                thumbEl.hidden = false;
                thumbPlaceholder.hidden = true;
            } else {
                thumbEl.hidden = true;
                thumbPlaceholder.hidden = false;
            }
        }

        if (filesEl) {
            /** @type {string[]} */
            const links = [];
            if (item.filePath) {
                links.push(`<li><a href="../../${escapeHtml(String(item.filePath))}" target="_blank" rel="noopener noreferrer">成果物ファイルを開く</a></li>`);
            }
            if (item.externalUrl) {
                links.push(`<li><a href="${escapeHtml(String(item.externalUrl))}" target="_blank" rel="noopener noreferrer">外部リンク</a></li>`);
            }
            filesEl.innerHTML = links.length
                ? links.join('')
                : '<li>リンクされた資料はありません。</li>';
        }

        detailRoot.hidden = false;
        detailRoot.setAttribute('aria-hidden', 'false');
        document.body.classList.add('modal-open');
    }

    function closeDetail() {
        if (!detailRoot) {
            return;
        }
        detailRoot.hidden = true;
        detailRoot.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('modal-open');
    }

    function bindFilters() {
        document.querySelectorAll('.fugaku-filter').forEach(btn => {
            btn.addEventListener('click', () => {
                activeFilter = btn.getAttribute('data-filter') || 'all';
                document.querySelectorAll('.fugaku-filter').forEach(other => {
                    const isActive = other === btn;
                    other.classList.toggle('is-active', isActive);
                    other.setAttribute('aria-selected', isActive ? 'true' : 'false');
                });
                renderList();
            });
        });
    }

    function bindSearch() {
        if (!searchInput) {
            return;
        }
        searchInput.addEventListener('input', () => {
            searchQuery = searchInput.value;
            if (searchClear) {
                searchClear.hidden = !searchQuery;
            }
            renderList();
        });
        if (searchClear) {
            searchClear.addEventListener('click', () => {
                searchInput.value = '';
                searchQuery = '';
                searchClear.hidden = true;
                searchInput.focus();
                renderList();
            });
        }
    }

    function bindList() {
        if (!listEl) {
            return;
        }
        listEl.addEventListener('click', event => {
            const target = event.target;
            if (!(target instanceof Element)) {
                return;
            }
            const button = target.closest('[data-open-detail]');
            if (!button) {
                return;
            }
            const id = Number(button.getAttribute('data-open-detail'));
            if (Number.isFinite(id)) {
                openDetail(id);
            }
        });
    }

    function bindDetail() {
        document.querySelectorAll('[data-fugaku-detail-close]').forEach(el => {
            el.addEventListener('click', closeDetail);
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                closeDetail();
            }
        });
    }

    async function init() {
        try {
            const response = await fetch('../../data/fugaku.json');
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            allItems = Array.isArray(data) ? data : [];
        } catch (err) {
            console.error(err);
            if (listEl) {
                listEl.innerHTML = '<p class="contest-archive__empty">データを読み込めませんでした。</p>';
            }
            return;
        }

        bindFilters();
        bindSearch();
        bindList();
        bindDetail();
        renderList();
    }

    document.addEventListener('DOMContentLoaded', init);
})();