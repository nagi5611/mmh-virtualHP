/** @typedef {'light' | 'quality'} ThreeDgsMode */

/** @type {Record<ThreeDgsMode, { label: string, hint: string, content: string, settings: string, poster: string, budget?: string }>} */
export const MODES = {
    light: {
        label: '軽量化メタバース',
        hint: '通信量の目安 約233MB（38タイル）・初回表示を優先',
        content: '../data/ver02/lcc2-result/20261213matsuyamaminami-2.lcc2',
        settings: '../settings-light.json',
        poster: 'https://mmh-virtual.jp/images/%E6%A0%A1%E8%88%8E%E5%85%A8%E4%BD%93.png',
        budget: '4',
    },
    quality: {
        label: '構成重視メタバース',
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
 * @param {ThreeDgsMode} mode
 * @returns {string}
 */
export function buildViewerSrc(mode) {
    const cfg = MODES[mode];
    const params = new URLSearchParams({
        content: cfg.content,
        settings: cfg.settings,
        poster: cfg.poster,
        lang: 'ja',
    });
    if (cfg.budget) {
        params.set('budget', cfg.budget);
    }
    return `./viewer/index.html?${params.toString()}`;
}