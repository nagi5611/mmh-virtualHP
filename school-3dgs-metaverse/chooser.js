/** モードのホップ選択と入場 */
import { MODES, MODE_ORDER } from './modes.js';

/**
 * @param {HTMLElement} root
 */
export function initModeHopPicker(root) {
    const detailTitle = root.querySelector('#hop-detail-title');
    const detailBody = root.querySelector('#hop-detail-body');
    const detailHint = root.querySelector('#hop-detail-hint');
    const enterBtn = root.querySelector('#hop-enter');

    if (!detailTitle || !detailBody || !detailHint || !enterBtn) {
        return;
    }

    /** @type {import('./modes.js').ThreeDgsMode} */
    let selected = 'quality';

    const nodes = MODE_ORDER.map((mode) => {
        const btn = root.querySelector(`[data-hop-mode="${mode}"]`);
        if (!(btn instanceof HTMLButtonElement)) {
            return null;
        }
        btn.addEventListener('click', () => setSelected(mode));
        return btn;
    }).filter(Boolean);

    /**
     * @param {import('./modes.js').ThreeDgsMode} mode
     */
    function setSelected(mode) {
        selected = mode;
        const cfg = MODES[mode];
        detailTitle.textContent = cfg.label;
        detailBody.textContent = cfg.description;
        detailHint.textContent = cfg.hint;
        nodes.forEach((node) => {
            const m = node.getAttribute('data-hop-mode');
            const on = m === mode;
            node.classList.toggle('is-selected', on);
            node.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        enterBtn.textContent = `${cfg.label}で入る →`;
    }

    enterBtn.addEventListener('click', () => {
        const url = new URL(window.location.href);
        url.searchParams.set('mode', selected);
        window.location.href = url.pathname + url.search;
    });

    setSelected(selected);
}