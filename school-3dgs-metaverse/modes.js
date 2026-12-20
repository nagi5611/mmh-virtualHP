/** @typedef {'light' | 'quality'} ThreeDgsMode */

/** @type {ThreeDgsMode} 入場時の既定モード（構成重視） */
export const DEFAULT_MODE = 'quality';

/** @type {ThreeDgsMode[]} ホップ選択の表示順（左→右） */
export const MODE_ORDER = ['quality', 'light'];

/** @type {Record<ThreeDgsMode, { label: string, hint: string, content: string, settings: string, poster: string, budget?: string }>} */
export const MODES = {
    light: {
        label: '軽量化メタバース',
        description: '初回の表示を優先します。回線や端末が控えめなとき向けです。',
        hint: '通信量の目安 約233MB（38タイル）・初回表示を優先',
        content: '../data/ver02/lcc2-result/20261213matsuyamaminami-2.lcc2',
        settings: '../settings-light.json',
        poster: 'https://mmh-virtual.jp/images/%E6%A0%A1%E8%88%8E%E5%85%A8%E4%BD%93.png',
        budget: '4',
    },
    quality: {
        label: '本館メタバース',
        description: '細部の再現を優先します。データ量は多めですが、校舎の質感に近い体験です。',
        hint: '通信量の目安 約546MB（81タイル）・細部の再現を優先',
        content: '../data/ver03/lcc2-result/20261213matsuyamaminami-3.lcc2',
        settings: '../settings-quality.json',
        poster: 'https://mmh-virtual.jp/images/%E6%A0%A1%E8%88%8E%E5%85%A8%E4%BD%93.png',
    },
};

/**
 * @param {string | null} raw
 * @returns {ThreeDgsMode | null}
 */
export function parseMode(raw) {
    if (raw === 'light' || raw === 'quality') {
        return raw;
    }
    return null;
}

/**
 * 入場モード（構成重視のみ。URL の mode クエリは使わない）
 * @returns {ThreeDgsMode}
 */
export function entryMode() {
    return DEFAULT_MODE;
}

/**
 * @param {ThreeDgsMode} mode
 * @returns {string}
 */
/**
 * シェルページ（index.html）から settings JSON を取得する URL
 * @param {ThreeDgsMode} mode
 * @returns {string}
 */
export function shellSettingsUrl(mode) {
    const rel = MODES[mode].settings.replace(/^\.\.\//, './');
    return new URL(rel, import.meta.url).href;
}

/**
 * @param {ThreeDgsMode} mode
 * @returns {string}
 */
export function buildViewerSrc(mode) {
    const cfg = MODES[mode];
    const params = new URLSearchParams({
        content: cfg.content,
        settings: cfg.settings,
        lang: 'ja',
        // 入場時のカメラ軌道アニメを再生しない（SuperSplat Viewer の公式フラグ）
        noanim: '',
    });
    if (cfg.budget) {
        params.set('budget', cfg.budget);
    }
    return `./viewer/index.html?${params.toString()}`;
}