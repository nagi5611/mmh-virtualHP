// 統合管理システム - JavaScript

// グローバル状態
const state = {
    currentTab: 'news',
    news: [],
    contests: [],
    posters: [],
    models: [],
    fugaku: [],
    fugakuDownloads: [],
    selectedItems: new Set(),
    searchTerm: '',
    filterValue: '',
    sortValue: 'date-desc',
    sortableInstances: {},
    downloadHistoryItemId: null
};

// 初期化
document.addEventListener('DOMContentLoaded', function() {
    initNavigation();
    initToolbar();
    initModal();
    initDownloadHistoryModal();
    loadAllData();
});

// ナビゲーション初期化
function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const tab = this.dataset.tab;
            switchTab(tab);
        });
    });
}

// タブ切り替え
function switchTab(tab) {
    state.currentTab = tab;
    state.selectedItems.clear();

    if (tab === 'fugaku' && state.sortValue === 'date-desc') {
        state.sortValue = 'order';
    }
    
    // ナビゲーション更新
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.tab === tab);
    });
    
    // タブコンテンツ更新
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.toggle('active', content.id === tab + 'Tab');
    });
    
    // ツールバー更新
    updateToolbar();
    
    // データ表示
    renderCurrentTab();
}

// ツールバー初期化
function initToolbar() {
    // 検索
    const searchInput = document.getElementById('searchInput');
    searchInput.addEventListener('input', debounce(function(e) {
        state.searchTerm = e.target.value.toLowerCase();
        renderCurrentTab();
    }, 300));
    
    // フィルタ
    const filterSelect = document.getElementById('filterSelect');
    filterSelect.addEventListener('change', function(e) {
        state.filterValue = e.target.value;
        renderCurrentTab();
    });
    
    // ソート
    const sortSelect = document.getElementById('sortSelect');
    sortSelect.addEventListener('change', function(e) {
        state.sortValue = e.target.value;
        renderCurrentTab();
    });
    
    // 新規追加ボタン
    const addNewBtn = document.getElementById('addNewBtn');
    addNewBtn.addEventListener('click', function() {
        openAddModal();
    });
    
    // 一括削除ボタン
    const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
    bulkDeleteBtn.addEventListener('click', function() {
        bulkDelete();
    });
    
    // 更新ボタン
    const refreshBtn = document.getElementById('refreshBtn');
    refreshBtn.addEventListener('click', function() {
        loadAllData();
    });
    
    // すべて選択
    ['News', 'Contests', 'Posters', 'Models', 'Fugaku'].forEach(type => {
        const checkbox = document.getElementById('selectAll' + type);
        if (checkbox) {
            checkbox.addEventListener('change', function(e) {
                selectAll(e.target.checked);
            });
        }
    });
}

// ツールバー更新
function updateToolbar() {
    const filterSelect = document.getElementById('filterSelect');
    filterSelect.innerHTML = '<option value="">すべて</option>';
    
    if (state.currentTab === 'news') {
        const tags = [...new Set(state.news.flatMap(item => item.tags || []))];
        tags.forEach(tag => {
            filterSelect.innerHTML += `<option value="${tag}">${tag}</option>`;
        });
    } else if (state.currentTab === 'contests') {
        // 年フィルタなし（検索のみ）
    } else if (state.currentTab === 'posters') {
        const types = ['発表ポスター', '発表論文', '発表提出動画', '発表スライド'];
        types.forEach(type => {
            filterSelect.innerHTML += `<option value="${type}">${type}</option>`;
        });
    } else if (state.currentTab === 'models') {
        const categories = [
            {value: 'high', label: 'High Poly'},
            {value: 'mid', label: 'Mid Poly'},
            {value: 'low', label: 'Low Poly'},
            {value: 'misc', label: 'Misc'}
        ];
        categories.forEach(cat => {
            filterSelect.innerHTML += `<option value="${cat.value}">${cat.label}</option>`;
        });
    } else if (state.currentTab === 'fugaku') {
        ['解析データ', '論文', '可視化', 'コード'].forEach(cat => {
            filterSelect.innerHTML += `<option value="${cat}">${cat}</option>`;
        });
    }

    const sortSelect = document.getElementById('sortSelect');
    if (state.currentTab === 'fugaku') {
        sortSelect.innerHTML = `
            <option value="order">表示順</option>
            <option value="date-desc">新しい順</option>
            <option value="date-asc">古い順</option>
            <option value="title-asc">タイトル順</option>
        `;
        if (!['order', 'date-desc', 'date-asc', 'title-asc'].includes(state.sortValue)) {
            state.sortValue = 'order';
        }
        sortSelect.value = state.sortValue;
    } else {
        sortSelect.innerHTML = `
            <option value="date-desc">新しい順</option>
            <option value="date-asc">古い順</option>
            <option value="title-asc">タイトル順</option>
        `;
        if (state.sortValue === 'order') {
            state.sortValue = 'date-desc';
        }
        sortSelect.value = state.sortValue;
    }
    
    // 一括削除ボタン表示
    const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
    bulkDeleteBtn.style.display = state.selectedItems.size > 0 ? 'block' : 'none';
}

// データ読み込み
async function loadAllData() {
    try {
        await Promise.all([
            loadNews(),
            loadContests(),
            loadPosters(),
            loadModels(),
            loadFugaku()
        ]);
        
        renderCurrentTab();
        updateCounts();
    } catch (error) {
        showToast('データ読み込みエラー', 'error');
        console.error(error);
    }
}

async function loadNews() {
    const response = await fetch('api/news.php');
    const result = await response.json();
    state.news = result.data || [];
}

async function loadContests() {
    const response = await fetch('api/contests.php');
    const result = await response.json();
    state.contests = result.data || [];
}

async function loadPosters() {
    const response = await fetch('api/posters.php');
    const result = await response.json();
    state.posters = result.data || [];
}

async function loadModels() {
    const response = await fetch('api/models.php');
    const result = await response.json();
    state.models = result.data || [];
}

async function loadFugaku() {
    const response = await fetch('api/fugaku.php');
    const result = await response.json();
    state.fugaku = result.data || [];
    try {
        const logResponse = await fetch('api/fugaku-downloads.php');
        const logResult = await logResponse.json();
        state.fugakuDownloads = logResult.data || [];
    } catch (error) {
        state.fugakuDownloads = [];
        console.error(error);
    }
}

// カウント更新
function updateCounts() {
    document.getElementById('newsCount').textContent = state.news.length;
    document.getElementById('contestsCount').textContent = state.contests.length;
    document.getElementById('postersCount').textContent = state.posters.length;
    document.getElementById('modelsCount').textContent = state.models.length;
    document.getElementById('fugakuCount').textContent = state.fugaku.length;
}

// 現在のタブをレンダリング
function renderCurrentTab() {
    switch (state.currentTab) {
        case 'news':
            renderNews();
            break;
        case 'contests':
            renderContests();
            break;
        case 'posters':
            renderPosters();
            break;
        case 'models':
            renderModels();
            break;
        case 'fugaku':
            renderFugaku();
            break;
    }
}

// ニュースレンダリング
function renderNews() {
    const grid = document.getElementById('newsGrid');
    let items = [...state.news];
    
    // フィルタ
    if (state.searchTerm) {
        items = items.filter(item => {
            const text = (item.text.ja + item.text.en + item.text.zh).toLowerCase();
            const tags = (item.tags || []).join(' ').toLowerCase();
            return text.includes(state.searchTerm) || tags.includes(state.searchTerm);
        });
    }
    
    if (state.filterValue) {
        items = items.filter(item => (item.tags || []).includes(state.filterValue));
    }
    
    // ソート
    items.sort((a, b) => {
        if (state.sortValue === 'date-desc') return b.date.localeCompare(a.date);
        if (state.sortValue === 'date-asc') return a.date.localeCompare(b.date);
        if (state.sortValue === 'title-asc') return a.text.ja.localeCompare(b.text.ja);
        return a.order - b.order;
    });
    
    if (items.length === 0) {
        grid.innerHTML = '<div class="loading">ニュースがありません</div>';
        return;
    }
    
    // ニュースはリスト形式で表示
    grid.className = 'items-list';
    grid.innerHTML = items.map(item => `
        <div class="item-list-row" data-id="${item.id}">
            <div class="item-checkbox">
                <input type="checkbox" ${state.selectedItems.has(item.id) ? 'checked' : ''} 
                       onchange="toggleSelect(${item.id}, this.checked)">
            </div>
            <div class="item-list-content">
                <div class="item-list-main">
                    <div class="item-title">${escapeHtml(item.text.ja)}</div>
                    <div class="item-meta">${item.date}</div>
                </div>
            </div>
            <div class="item-list-actions">
                <button class="item-btn" onclick="editItem(${item.id})">編集</button>
                <button class="item-btn danger" onclick="deleteItem(${item.id})">削除</button>
            </div>
        </div>
    `).join('');
    
    initSortable('newsGrid');
}

function getContestName(contestId) {
    const contest = state.contests.find(c => c.id === contestId);
    return contest ? contest.name : '未設定';
}

function getMaterialFilePath(item) {
    return item.filePath || item.pdfPath || '';
}

// コンテストレンダリング
function renderContests() {
    const grid = document.getElementById('contestsGrid');
    let items = [...state.contests];

    if (state.searchTerm) {
        items = items.filter(item => {
            const text = ((item.name || '') + (item.description || '')).toLowerCase();
            return text.includes(state.searchTerm);
        });
    }

    items.sort((a, b) => {
        if (state.sortValue === 'title-asc') return a.name.localeCompare(b.name);
        return (a.order ?? 999999) - (b.order ?? 999999);
    });

    if (items.length === 0) {
        grid.innerHTML = '<div class="loading">コンテストがありません</div>';
        return;
    }

    grid.innerHTML = items.map(item => `
        <div class="item-card" data-id="${item.id}">
            <div class="item-card-header">
                <div class="item-checkbox">
                    <input type="checkbox" ${state.selectedItems.has(item.id) ? 'checked' : ''}
                           onchange="toggleSelect(${item.id}, this.checked)">
                </div>
                <div class="item-content">
                    ${item.thumbPath ? `<img src="../${escapeHtml(item.thumbPath)}" alt="" style="width:100%; height:140px; object-fit:cover; margin-bottom:12px; border-radius:8px; border:1px solid #e2e8f0;">` : ''}
                    <div class="item-title">${escapeHtml(item.name)}</div>
                    ${item.description ? `<p class="item-meta" style="margin-top:8px;">${escapeHtml(item.description)}</p>` : ''}
                </div>
            </div>
            <div class="item-actions">
                <button class="item-btn" onclick="editItem(${item.id})">編集</button>
                <button class="item-btn danger" onclick="deleteItem(${item.id})">削除</button>
            </div>
        </div>
    `).join('');

    initSortable('contestsGrid');
}

// 資料レンダリング
function renderPosters() {
    const grid = document.getElementById('postersGrid');
    let items = [...state.posters];
    
    // フィルタ
    if (state.searchTerm) {
        items = items.filter(item => {
            const contestName = getContestName(item.contestId).toLowerCase();
            const text = ((item.title || '') + contestName + (item.description || '') + (item.type || '')).toLowerCase();
            return text.includes(state.searchTerm);
        });
    }

    if (state.filterValue) {
        items = items.filter(item => item.type === state.filterValue);
    }
    
    // ソート
    items.sort((a, b) => {
        if (state.sortValue === 'title-asc') return (a.type || a.title).localeCompare(b.type || b.title);
        return a.order - b.order;
    });
    
    if (items.length === 0) {
        grid.innerHTML = '<div class="loading">資料がありません</div>';
        return;
    }

    grid.innerHTML = items.map(item => {
        const filePath = getMaterialFilePath(item);
        return `
        <div class="item-card" data-id="${item.id}">
            <div class="item-card-header">
                <div class="item-checkbox">
                    <input type="checkbox" ${state.selectedItems.has(item.id) ? 'checked' : ''}
                           onchange="toggleSelect(${item.id}, this.checked)">
                </div>
                <div class="item-content">
                    <div class="item-title">${escapeHtml(item.type || item.title)}</div>
                    <div class="item-meta">${escapeHtml(getContestName(item.contestId))}</div>
                    <div class="item-tags">
                        ${(item.tags || []).map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}
                    </div>
                </div>
            </div>
            <div class="item-actions">
                ${filePath ? `<a href="../${filePath}" class="item-btn" target="_blank">ファイル</a>` : ''}
                ${item.externalUrl ? `<a href="${escapeHtml(item.externalUrl)}" class="item-btn" target="_blank" rel="noopener noreferrer">外部リンク</a>` : ''}
                <button class="item-btn" onclick="editItem(${item.id})">編集</button>
                <button class="item-btn danger" onclick="deleteItem(${item.id})">削除</button>
            </div>
        </div>
    `}).join('');
    
    initSortable('postersGrid');
}

// モデルレンダリング
function renderModels() {
    const grid = document.getElementById('modelsGrid');
    let items = [...state.models];
    
    // フィルタ
    if (state.searchTerm) {
        items = items.filter(item => {
            const text = (item.title + item.category + item.description).toLowerCase();
            return text.includes(state.searchTerm);
        });
    }
    
    if (state.filterValue) {
        items = items.filter(item => item.category === state.filterValue);
    }
    
    // ソート
    items.sort((a, b) => {
        if (state.sortValue === 'title-asc') return a.title.localeCompare(b.title);
        if (state.sortValue === 'title-desc') return b.title.localeCompare(a.title);
        return a.order - b.order;
    });
    
    if (items.length === 0) {
        grid.innerHTML = '<div class="loading">モデルがありません</div>';
        return;
    }
    
    grid.innerHTML = items.map(item => `
        <div class="item-card" data-id="${item.id}">
            <div class="item-card-header">
                <div class="item-checkbox">
                    <input type="checkbox" ${state.selectedItems.has(item.id) ? 'checked' : ''} 
                           onchange="toggleSelect(${item.id}, this.checked)">
                </div>
                <div class="item-content">
                    <div class="item-title">${escapeHtml(item.title)}</div>
                    <div class="item-meta">${item.poly} | ${item.fileSize} | ${item.note}</div>
                    ${item.thumbPath ? `<img src="../development/${item.thumbPath}" style="width:100%; height:150px; object-fit:cover; margin-top:8px; border-radius:8px;">` : ''}
                </div>
            </div>
            <div class="item-actions">
                <a href="../development/${item.glbPath}" class="item-btn" download>GLBダウンロード</a>
                <button class="item-btn" onclick="editItem(${item.id})">編集</button>
                <button class="item-btn danger" onclick="deleteItem(${item.id})">削除</button>
            </div>
        </div>
    `).join('');
    
    initSortable('modelsGrid');
}

function getFugakuTypeLabel(type) {
    if (type === 'paper' || type === '論文') {
        return '論文';
    }
    if (type === '可視化') {
        return '可視化';
    }
    if (type === 'コード') {
        return 'コード';
    }
    if (type === 'simulation' || type === '解析データ' || !type) {
        return '解析データ';
    }
    return type;
}

// 富岳成果物レンダリング
function renderFugaku() {
    const grid = document.getElementById('fugakuGrid');
    let items = [...state.fugaku];

    if (state.searchTerm) {
        items = items.filter(item => {
            const text = [
                item.title,
                item.summary,
                item.scenario,
                getFugakuTypeLabel(item.type),
                ...(item.tags || []),
            ].join(' ').toLowerCase();
            return text.includes(state.searchTerm);
        });
    }

    if (state.filterValue) {
        items = items.filter(item => getFugakuTypeLabel(item.type) === state.filterValue);
    }

    items.sort((a, b) => {
        if (state.sortValue === 'order') {
            return (a.order ?? 0) - (b.order ?? 0);
        }
        if (state.sortValue === 'title-asc') {
            return (a.title || '').localeCompare(b.title || '');
        }
        if (state.sortValue === 'date-desc') {
            return (b.runDate || '').localeCompare(a.runDate || '');
        }
        if (state.sortValue === 'date-asc') {
            return (a.runDate || '').localeCompare(b.runDate || '');
        }
        return (a.order ?? 0) - (b.order ?? 0);
    });

    if (items.length === 0) {
        grid.innerHTML = '<div class="loading">富岳成果物がありません</div>';
        return;
    }

    const sortedAll = [...state.fugaku].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const orderIndexById = new Map(sortedAll.map((entry, index) => [Number(entry.id), index]));

    grid.innerHTML = items.map(item => {
        const publishedBadge = item.published ? '' : '<span class="tag" style="background:#fef3c7;color:#92400e">非公開</span>';
        const downloads = (state.fugakuDownloads || []).filter(row => Number(row.itemId) === Number(item.id));
        const downloadCount = downloads.length;
        const orderIndex = orderIndexById.get(Number(item.id)) ?? 0;
        const canMoveLeft = orderIndex > 0;
        const canMoveRight = orderIndex < sortedAll.length - 1;
        return `
        <div class="item-card fugaku-item-card" data-id="${item.id}">
            <div class="item-card-header">
                <div class="item-checkbox">
                    <input type="checkbox" ${state.selectedItems.has(item.id) ? 'checked' : ''}
                           onchange="toggleSelect(${item.id}, this.checked)">
                </div>
                <div class="fugaku-drag-handle" title="ドラッグで並び替え" aria-hidden="true">⠿</div>
                <div class="item-content">
                    ${item.thumbnailPath ? `<img src="../${escapeHtml(item.thumbnailPath)}" alt="" class="fugaku-card-thumb">` : ''}
                    <div class="item-title">${escapeHtml(item.title)}</div>
                    <div class="item-meta">${escapeHtml(getFugakuTypeLabel(item.type))}${item.runDate ? ` | ${escapeHtml(item.runDate)}` : ''}</div>
                    <div class="item-meta fugaku-download-stat">ダウンロード数: <strong>${downloadCount}</strong></div>
                    <div class="item-tags" style="margin-top:8px;">
                        ${publishedBadge}
                    </div>
                </div>
            </div>
            <div class="item-actions item-actions-wrap">
                ${item.filePath ? `<a href="../${escapeHtml(item.filePath)}" class="item-btn" target="_blank" rel="noopener noreferrer">ファイル</a>` : ''}
                <button type="button" class="item-btn" onclick="openFugakuDownloadHistory(${item.id})">ダウンロード履歴</button>
                <button type="button" class="item-btn item-reorder-btn" ${canMoveLeft ? '' : 'disabled'} onclick="moveFugakuItem(${item.id}, -1)" title="前に移動">←</button>
                <button type="button" class="item-btn item-reorder-btn" ${canMoveRight ? '' : 'disabled'} onclick="moveFugakuItem(${item.id}, 1)" title="後ろに移動">→</button>
                <button type="button" class="item-btn" onclick="editItem(${item.id})">編集</button>
                <button type="button" class="item-btn danger" onclick="deleteItem(${item.id})">削除</button>
            </div>
        </div>
    `;
    }).join('');

    initSortable('fugakuGrid');
}

// Sortable初期化
function initSortable(gridId) {
    const grid = document.getElementById(gridId);
    if (!grid) return;
    
    // 既存のSortableを破棄
    if (state.sortableInstances[gridId]) {
        state.sortableInstances[gridId].destroy();
    }
    
    const sortableOptions = {
        animation: 150,
        ghostClass: 'sortable-ghost',
        onEnd: function() {
            saveOrder();
        }
    };

    if (gridId === 'fugakuGrid') {
        sortableOptions.handle = '.fugaku-drag-handle';
        sortableOptions.draggable = '.fugaku-item-card';
    } else {
        sortableOptions.handle = '.item-card';
    }

    state.sortableInstances[gridId] = Sortable.create(grid, sortableOptions);
}

// 並び順保存
async function saveOrder() {
    const gridId = state.currentTab + 'Grid';
    const grid = document.getElementById(gridId);
    const cards = grid.querySelectorAll('.item-card');
    const orders = Array.from(cards).map(card => parseInt(card.dataset.id));
    
    const endpoint = `api/${state.currentTab}.php`;
    
    try {
        const response = await fetch(endpoint, {
            method: 'PATCH',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({orders})
        });
        
        const result = await response.json();
        if (result.status === 'success') {
            if (state.currentTab === 'fugaku') {
                state.sortValue = 'order';
                const sortSelect = document.getElementById('sortSelect');
                if (sortSelect) sortSelect.value = 'order';
            }
            await loadAllData();
            showToast('並び順を保存しました', 'success');
        }
    } catch (error) {
        showToast('並び順の保存に失敗しました', 'error');
        console.error(error);
    }
}

function getFugakuItemsSortedByOrder() {
    return [...state.fugaku].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

async function saveFugakuOrderIds(orders) {
    const response = await fetch('api/fugaku.php', {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({orders})
    });
    const result = await response.json();
    if (result.status === 'success') {
        state.sortValue = 'order';
        const sortSelect = document.getElementById('sortSelect');
        if (sortSelect) sortSelect.value = 'order';
        await loadAllData();
        showToast('並び順を保存しました', 'success');
        return true;
    }
    showToast(result.error || '並び順の保存に失敗しました', 'error');
    return false;
}

async function moveFugakuItem(id, delta) {
    if (state.currentTab !== 'fugaku') return;
    const sorted = getFugakuItemsSortedByOrder();
    const idx = sorted.findIndex((item) => Number(item.id) === Number(id));
    if (idx < 0) return;
    const target = idx + delta;
    if (target < 0 || target >= sorted.length) return;
    [sorted[idx], sorted[target]] = [sorted[target], sorted[idx]];
    await saveFugakuOrderIds(sorted.map((item) => item.id));
}

// 選択トグル
function toggleSelect(id, checked) {
    if (checked) {
        state.selectedItems.add(id);
    } else {
        state.selectedItems.delete(id);
    }
    updateToolbar();
}

// すべて選択
function selectAll(checked) {
    const items = state.currentTab === 'news' ? state.news :
                  state.currentTab === 'contests' ? state.contests :
                  state.currentTab === 'posters' ? state.posters :
                  state.currentTab === 'fugaku' ? state.fugaku : state.models;
    
    if (checked) {
        items.forEach(item => state.selectedItems.add(item.id));
    } else {
        state.selectedItems.clear();
    }
    
    renderCurrentTab();
    updateToolbar();
}

// APIレスポンスの成功判定ヘルパー関数
function isApiSuccess(result) {
    // result.dataが存在する、またはresult.statusが存在してresult.errorが存在しない場合を成功とする
    return (result.data !== undefined) || (result.status && !result.error);
}

// 一括削除
async function bulkDelete() {
    if (state.selectedItems.size === 0) return;
    
    if (!confirm(`選択した${state.selectedItems.size}件を削除しますか？`)) return;
    
    const endpoint = `api/${state.currentTab}.php`;
    const ids = Array.from(state.selectedItems);
    
    try {
        const response = await fetch(endpoint, {
            method: 'DELETE',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ids})
        });
        
        const result = await response.json();
        console.log('Bulk delete response:', result);
        console.log('isApiSuccess:', isApiSuccess(result));
        
        if (isApiSuccess(result)) {
            state.selectedItems.clear();
            await loadAllData();
            showToast('削除しました', 'success');
        } else {
            console.error('Bulk delete failed:', result);
            showToast(result.error || '削除に失敗しました', 'error');
        }
    } catch (error) {
        showToast('削除エラー', 'error');
        console.error('Bulk delete error:', error);
    }
}

// 単一削除
async function deleteItem(id) {
    if (!confirm('削除しますか？')) return;
    
    const endpoint = `api/${state.currentTab}.php`;
    
    try {
        const response = await fetch(endpoint, {
            method: 'DELETE',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ids: [id]})
        });
        
        const result = await response.json();
        console.log('Delete response:', result);
        console.log('isApiSuccess:', isApiSuccess(result));
        
        if (isApiSuccess(result)) {
            await loadAllData();
            showToast('削除しました', 'success');
        } else {
            console.error('Delete failed:', result);
            showToast(result.error || '削除に失敗しました', 'error');
        }
    } catch (error) {
        showToast('削除エラー', 'error');
        console.error('Delete error:', error);
    }
}

// モーダル初期化
function initModal() {
    const modal = document.getElementById('editModal');
    const closeBtn = document.getElementById('modalCloseBtn');
    const cancelBtn = document.getElementById('modalCancelBtn');
    const overlay = modal.querySelector('.modal-overlay');
    
    [closeBtn, cancelBtn, overlay].forEach(el => {
        el.addEventListener('click', closeModal);
    });
    
    const form = document.getElementById('editForm');
    form.addEventListener('submit', handleFormSubmit);
}

// モーダルを開く
function openAddModal() {
    const modal = document.getElementById('editModal');
    const title = document.getElementById('modalTitle');
    const form = document.getElementById('editForm');
    
    title.textContent = '新規追加';
    form.innerHTML = getFormHTML();
    form.dataset.mode = 'add';
    
    modal.classList.add('active');
}

// 編集モーダルを開く
async function editItem(id) {
    const modal = document.getElementById('editModal');
    const title = document.getElementById('modalTitle');
    const form = document.getElementById('editForm');
    
    let item;
    if (state.currentTab === 'news') {
        item = state.news.find(n => n.id === id);
    } else if (state.currentTab === 'contests') {
        item = state.contests.find(c => c.id === id);
    } else if (state.currentTab === 'posters') {
        item = state.posters.find(p => p.id === id);
    } else if (state.currentTab === 'fugaku') {
        item = state.fugaku.find(f => f.id === id);
    } else {
        item = state.models.find(m => m.id === id);
    }
    
    if (!item) return;
    
    title.textContent = '編集';
    form.innerHTML = getFormHTML(item);
    form.dataset.mode = 'edit';
    form.dataset.id = id;
    
    modal.classList.add('active');
}

// フォームHTML取得
function getFormHTML(item = null) {
    if (state.currentTab === 'news') {
        return `
            <div class="form-group">
                <label class="form-label required">日付</label>
                <input type="text" class="form-input" name="date" value="${item?.date || ''}" required placeholder="2025.01.31">
            </div>
            <div class="form-group">
                <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 8px;">
                    <label class="form-label required" style="margin: 0; flex: 1;">日本語テキスト</label>
                    <button type="button" class="btn btn-secondary" id="btnTranslateNews" onclick="translateText()">確定</button>
                </div>
                <textarea class="form-textarea" name="textJa" required>${item?.text.ja || ''}</textarea>
            </div>
            <div class="form-group">
                <label class="form-label">英語テキスト</label>
                <textarea class="form-textarea" name="textEn">${item?.text.en || ''}</textarea>
            </div>
            <div class="form-group">
                <label class="form-label">中国語テキスト</label>
                <textarea class="form-textarea" name="textZh">${item?.text.zh || ''}</textarea>
            </div>
        `;
    } else if (state.currentTab === 'contests') {
        return `
            <div class="form-group">
                <label class="form-label required">コンテスト名</label>
                <input type="text" class="form-input" name="name" value="${escapeHtml(item?.name || '')}" required>
            </div>
            <div class="form-group">
                <label class="form-label">説明</label>
                <textarea class="form-textarea" name="description">${escapeHtml(item?.description || '')}</textarea>
            </div>
            <div class="form-group">
                <label class="form-label">サムネイル画像</label>
                <input type="file" class="form-input" name="thumbFile" accept=".png,.jpg,.jpeg,.webp">
                ${item?.thumbPath ? `<img src="../${escapeHtml(item.thumbPath)}" alt="" style="width:100%; max-width:240px; margin-top:12px; border-radius:8px; border:1px solid #e2e8f0;">` : ''}
                <p class="form-help">PNG / JPG / WEBP。未設定の場合はプレースホルダー表示になります。</p>
            </div>
        `;
    } else if (state.currentTab === 'posters') {
        const contestOptions = state.contests.map(contest => `
            <option value="${contest.id}" ${Number(item?.contestId) === Number(contest.id) ? 'selected' : ''}>${escapeHtml(contest.name)}</option>
        `).join('');
        const materialTypes = ['発表ポスター', '発表論文', '発表提出動画', '発表スライド'];
        const typeOptions = materialTypes.map(type => `
            <option value="${type}" ${item?.type === type ? 'selected' : ''}>${type}</option>
        `).join('');

        return `
            <div class="form-group">
                <label class="form-label required">コンテスト</label>
                <select class="form-select" name="contestId" required>
                    <option value="">選択してください</option>
                    ${contestOptions}
                </select>
                ${state.contests.length === 0 ? '<p class="form-help">先にコンテストタブでコンテストを追加してください。</p>' : ''}
            </div>
            <div class="form-group">
                <label class="form-label required">種別</label>
                <select class="form-select" name="type" required>
                    ${typeOptions}
                </select>
            </div>
            <div class="form-group">
                <label class="form-label ${item ? '' : ''}">ファイル（PDF / 動画）</label>
                <input type="file" class="form-input" name="file" accept=".pdf,.mp4,.webm,.mov">
                ${item ? '<p class="form-help">変更しない場合は選択不要</p>' : '<p class="form-help">ファイルまたは外部URLのいずれかが必要です</p>'}
            </div>
            <div class="form-group">
                <label class="form-label">外部URL（YouTube など）</label>
                <input type="url" class="form-input" name="externalUrl" value="${escapeHtml(item?.externalUrl || '')}" placeholder="https://youtu.be/...">
            </div>
            <div class="form-group">
                <label class="form-label">タグ（カンマ区切り）</label>
                <input type="text" class="form-input" name="tags" value="${(item?.tags || []).join(', ')}">
            </div>
        `;
    } else if (state.currentTab === 'fugaku') {
        const isPublished = item ? item.published !== false : true;
        const category = item ? getFugakuTypeLabel(item.type) : '解析データ';
        return `
            <div class="form-group">
                <label class="form-label required">区分</label>
                <select class="form-select" name="type" required>
                    <option value="解析データ" ${category === '解析データ' ? 'selected' : ''}>解析データ</option>
                    <option value="論文" ${category === '論文' ? 'selected' : ''}>論文</option>
                    <option value="可視化" ${category === '可視化' ? 'selected' : ''}>可視化</option>
                    <option value="コード" ${category === 'コード' ? 'selected' : ''}>コード</option>
                </select>
            </div>
            <div class="form-group">
                <label class="form-label required">成果物</label>
                <input type="text" class="form-input" name="title" value="${escapeHtml(item?.title || '')}" required>
            </div>
            <div class="form-group">
                <label class="form-label">概要</label>
                <textarea class="form-textarea" name="summary">${escapeHtml(item?.summary || '')}</textarea>
            </div>
            <input type="hidden" name="runDate" value="${getTodayDateString()}">
            <p class="form-help">更新日は保存時に自動で今日（${escapeHtml(getTodayDateString())}）になります。</p>
            <div class="form-group">
                <label class="form-label">シナリオ・メモ</label>
                <textarea class="form-textarea" name="scenario">${escapeHtml(item?.scenario || '')}</textarea>
                <p class="form-help">公開一覧では、成果物名の下に見出しなしで表示されます。</p>
            </div>
            <div class="form-group">
                <label class="form-label required">形式・容量</label>
                <input type="file" class="form-input" name="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.mp4,.zip" ${item ? '' : 'required'}>
                ${item ? '<p class="form-help">変更しない場合は選択不要</p>' : '<p class="form-help">成果物ファイルを指定してください。</p>'}
            </div>
            <div class="form-group">
                <input type="hidden" name="published" value="0">
                <label class="checkbox-label">
                    <input type="checkbox" name="published" value="1" ${isPublished ? 'checked' : ''}>
                    <span>公開ページに表示する</span>
                </label>
            </div>
        `;
    } else {
        const polyNum = item ? item.poly.match(/\d+\.?\d*/)?.[0] || '' : '';
        const hasTexture = item ? item.note.includes('テクスチャ有り') : false;
        
        return `
            <div class="form-group">
                <label class="form-label required">タイトル</label>
                <input type="text" class="form-input" name="title" value="${item?.title || ''}" required>
            </div>
            <div class="form-group">
                <label class="form-label required">カテゴリ</label>
                <select class="form-select" name="category" required>
                    <option value="high" ${item?.category === 'high' ? 'selected' : ''}>High Poly（高ポリ）</option>
                    <option value="mid" ${item?.category === 'mid' ? 'selected' : ''}>Mid Poly（中ポリ）</option>
                    <option value="low" ${item?.category === 'low' ? 'selected' : ''}>Low Poly（低ポリ）</option>
                    <option value="misc" ${item?.category === 'misc' ? 'selected' : ''}>Misc（その他）</option>
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">ポリゴン数（万ポリ）</label>
                <input type="number" step="0.01" class="form-input" name="polyNum" value="${polyNum}">
            </div>
            <div class="form-group">
                <label class="checkbox-label">
                    <input type="checkbox" name="hasTexture" value="1" ${hasTexture ? 'checked' : ''}>
                    <span>テクスチャ有り</span>
                </label>
            </div>
            <div class="form-group">
                <label class="form-label">説明</label>
                <textarea class="form-textarea" name="description">${item?.description || ''}</textarea>
            </div>
            <div class="form-group">
                <label class="form-label ${item ? '' : 'required'}">GLBファイル</label>
                <input type="file" class="form-input" name="glbFile" accept=".glb,.gltf" ${item ? '' : 'required'}>
                ${item ? '<p class="form-help">変更しない場合は選択不要</p>' : ''}
            </div>
            <div class="form-group">
                <label class="form-label ${item ? '' : 'required'}">サムネイル画像</label>
                <input type="file" class="form-input" name="thumbFile" accept=".png,.jpg,.jpeg,.webp" ${item ? '' : 'required'}>
                ${item ? '<p class="form-help">変更しない場合は選択不要</p>' : ''}
            </div>
        `;
    }
}

// AI翻訳
async function translateText() {
    const jaInput = document.querySelector('[name="textJa"]');
    const textJa = jaInput ? jaInput.value.trim() : '';
    if (!textJa) {
        showToast('日本語テキストを入力してください', 'error');
        return;
    }

    const translateBtn = document.getElementById('btnTranslateNews');
    showToast('高精度翻訳中…', 'info', 0);
    if (translateBtn) {
        translateBtn.disabled = true;
        translateBtn.textContent = '高精度翻訳中…';
    }

    try {
        const response = await fetch('api/translate.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({text: textJa})
        });

        const result = await response.json();

        console.log('Translation response:', result);

        if (result.data && typeof result.data === 'object') {
            const enField = document.querySelector('[name="textEn"]');
            const zhField = document.querySelector('[name="textZh"]');
            const errors = [];

            if (typeof result.data.en === 'string' && enField) {
                enField.value = result.data.en;
            } else if (result.data.en?.error) {
                errors.push(`英語: ${result.data.en.error}`);
            }

            if (typeof result.data.zh === 'string' && zhField) {
                zhField.value = result.data.zh;
            } else if (result.data.zh?.error) {
                errors.push(`中国語: ${result.data.zh.error}`);
            }

            if (errors.length) {
                showToast(errors.join(' / '), 'error');
                return;
            }

            if (result.data.en !== undefined || result.data.zh !== undefined) {
                showToast('翻訳完了', 'success');
                return;
            }
        }

        if (result.error) {
            showToast(result.error, 'error');
        } else {
            console.error('Unexpected response structure:', result);
            showToast('翻訳に失敗しました: 予期しないレスポンス形式', 'error');
        }
    } catch (error) {
        showToast('翻訳エラー', 'error');
        console.error(error);
    } finally {
        if (translateBtn) {
            translateBtn.disabled = false;
            translateBtn.textContent = '確定';
        }
    }
}

// nginx の 413 は HTML を返す。multipart 保存では JSON として読まない。
async function readMultipartSaveResult(response) {
    if (response.status === 413) {
        return { error: 'ファイルが大きすぎるため、サーバーで受け付けられませんでした' };
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
        const text = await response.text();
        const brief = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
        return { error: brief ? `保存に失敗しました: ${brief}` : '保存に失敗しました' };
    }

    return response.json();
}

// フォーム送信
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const form = e.target;
    const mode = form.dataset.mode;
    const id = form.dataset.id;
    
    const formData = new FormData(form);
    
    // ニュースはJSON形式
    if (state.currentTab === 'news') {
        const data = {
            date: formData.get('date'),
            text: {
                ja: formData.get('textJa'),
                en: formData.get('textEn'),
                zh: formData.get('textZh')
            },
            tags: []
        };

        if (mode === 'edit') data.id = parseInt(id, 10);

        const method = mode === 'add' ? 'POST' : 'PUT';

        try {
            const response = await fetch('api/news.php', {
                method,
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (isApiSuccess(result)) {
                closeModal();
                await loadAllData();
                showToast(mode === 'add' ? '追加しました' : '更新しました', 'success');
            } else {
                showToast(result.error || '保存に失敗しました', 'error');
            }
        } catch (error) {
            showToast('保存エラー', 'error');
            console.error('Save error:', error);
        }
    } else {
        // コンテスト・資料・モデルはマルチパート
        if (mode === 'edit') {
            formData.append('_method', 'PUT');
            formData.append('id', id);
        }

        if (state.currentTab === 'fugaku') {
            formData.set('runDate', getTodayDateString());
        }
        
        try {
            const response = await fetch(`api/${state.currentTab}.php`, {
                method: 'POST',
                body: formData
            });

            const result = await readMultipartSaveResult(response);
            
            // 成功判定
            if (isApiSuccess(result)) {
                closeModal();
                await loadAllData();
                showToast(mode === 'add' ? '追加しました' : '更新しました', 'success');
            } else {
                showToast(result.error || '保存に失敗しました', 'error');
            }
        } catch (error) {
            showToast('保存エラー', 'error');
            console.error(error);
        }
    }
}

// モーダルを閉じる
function closeModal() {
    const modal = document.getElementById('editModal');
    modal.classList.remove('active');
}

// トースト表示（durationMs=0 のときは手動で次の showToast まで非表示にしない）
function showToast(message, type = 'success', durationMs = 3000) {
    const toast = document.getElementById('toast');
    if (showToast._hideTimer) {
        clearTimeout(showToast._hideTimer);
        showToast._hideTimer = null;
    }
    toast.textContent = message;
    toast.className = 'toast show ' + type;

    if (durationMs > 0) {
        showToast._hideTimer = setTimeout(() => {
            toast.classList.remove('show');
            showToast._hideTimer = null;
        }, durationMs);
    }
}

// ユーティリティ
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function getTodayDateString() {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    const local = new Date(now.getTime() - offset * 60 * 1000);
    return local.toISOString().slice(0, 10);
}

function formatDownloadTimestamp(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString('ja-JP', { hour12: false });
}

function getDownloadsForFugakuItem(itemId) {
    return (state.fugakuDownloads || []).filter((row) => Number(row.itemId) === Number(itemId));
}

function initDownloadHistoryModal() {
    const modal = document.getElementById('downloadHistoryModal');
    if (!modal) return;

    modal.querySelectorAll('[data-close-download-history]').forEach((el) => {
        el.addEventListener('click', closeFugakuDownloadHistory);
    });
    const closeBtn = document.getElementById('downloadHistoryCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeFugakuDownloadHistory);

    const csvBtn = document.getElementById('downloadHistoryCsvBtn');
    if (csvBtn) {
        csvBtn.addEventListener('click', exportFugakuDownloadHistoryCsv);
    }
}

function openFugakuDownloadHistory(itemId) {
    const item = state.fugaku.find((entry) => Number(entry.id) === Number(itemId));
    if (!item) return;

    state.downloadHistoryItemId = Number(itemId);
    const modal = document.getElementById('downloadHistoryModal');
    const title = document.getElementById('downloadHistoryTitle');
    const summary = document.getElementById('downloadHistorySummary');
    const tbody = document.getElementById('downloadHistoryTableBody');
    const empty = document.getElementById('downloadHistoryEmpty');
    const tableWrap = document.getElementById('downloadHistoryTableWrap');

    const rows = getDownloadsForFugakuItem(itemId);
    title.textContent = `ダウンロード履歴: ${item.title}`;
    summary.textContent = `ダウンロード数: ${rows.length} 件`;

    if (rows.length === 0) {
        tbody.innerHTML = '';
        tableWrap.hidden = true;
        empty.hidden = false;
    } else {
        empty.hidden = true;
        tableWrap.hidden = false;
        tbody.innerHTML = rows.map((row) => `
            <tr>
                <td>${escapeHtml(row.name || '')}</td>
                <td>${escapeHtml(row.email || '')}</td>
                <td>${escapeHtml(formatDownloadTimestamp(row.downloadedAt || ''))}</td>
                <td>${escapeHtml(row.filePath || row.title || '')}</td>
            </tr>
        `).join('');
    }

    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
}

function closeFugakuDownloadHistory() {
    const modal = document.getElementById('downloadHistoryModal');
    if (!modal) return;
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    state.downloadHistoryItemId = null;
}

function exportFugakuDownloadHistoryCsv() {
    const itemId = state.downloadHistoryItemId;
    if (!itemId) return;
    const item = state.fugaku.find((entry) => Number(entry.id) === Number(itemId));
    const rows = getDownloadsForFugakuItem(itemId);
    const header = ['成果物', '氏名', 'メール', '日時', 'ファイル'];
    const csvRows = [header, ...rows.map((row) => [
        item?.title || '',
        row.name || '',
        row.email || '',
        row.downloadedAt || '',
        row.filePath || row.title || ''
    ])];

    const escapeCsv = (cell) => {
        const text = String(cell ?? '');
        if (/[",\n\r]/.test(text)) {
            return `"${text.replace(/"/g, '""')}"`;
        }
        return text;
    };

    const csv = `\uFEFF${csvRows.map((line) => line.map(escapeCsv).join(',')).join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeTitle = (item?.title || 'fugaku').replace(/[\\/:*?"<>|]/g, '_').slice(0, 40);
    link.href = url;
    link.download = `fugaku-downloads-${safeTitle}-${itemId}.csv`;
    link.click();
    URL.revokeObjectURL(url);
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}
