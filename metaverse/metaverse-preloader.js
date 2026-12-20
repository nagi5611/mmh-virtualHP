/** 校舎全体メタバース等と同型の DNA プリローダー（表示時間をミリ秒で指定可能） */

const DEFAULT_DURATION_MS = 3000;

/**
 * @param {HTMLElement} container
 * @param {number} x
 * @param {number} y
 * @param {'red' | 'blue'} type
 */
function createTrailPoint(container, x, y, type) {
    const trailPoint = document.createElement('div');
    trailPoint.className = `mv-preloader__trail-point mv-preloader__trail-point--${type}`;
    trailPoint.style.left = `${x - 3}px`;
    trailPoint.style.top = `${y - 3}px`;
    container.appendChild(trailPoint);

    window.setTimeout(() => {
        trailPoint.classList.add('is-fade-out');
        window.setTimeout(() => {
            trailPoint.remove();
        }, 200);
    }, 200);
}

/**
 * @param {{
 *   root?: HTMLElement | null,
 *   durationMs?: number,
 *   statusText?: string,
 *   onFinished?: () => void,
 * }} options
 */
export function startMetaversePreloader(options = {}) {
    const root = options.root ?? document.getElementById('preloader');
    if (!root) {
        options.onFinished?.();
        return;
    }

    const durationMs = options.durationMs ?? DEFAULT_DURATION_MS;
    const stepMs = durationMs / 100;
    const redBall = root.querySelector('.mv-preloader__ball--red');
    const blueBall = root.querySelector('.mv-preloader__ball--blue');
    const progressPercentage = root.querySelector('.mv-preloader__percent');
    const loadBar = root.querySelector('.mv-preloader__load-bar');
    const statusEl = root.querySelector('.mv-preloader__status');

    if (!(redBall instanceof HTMLElement) || !(blueBall instanceof HTMLElement) || !(loadBar instanceof HTMLElement) || !(progressPercentage instanceof HTMLElement)) {
        options.onFinished?.();
        return;
    }

    if (statusEl instanceof HTMLElement && options.statusText) {
        statusEl.textContent = options.statusText;
    }

    let progress = 0;

    const finish = () => {
        root.classList.add('is-hidden');
        window.setTimeout(() => {
            root.remove();
            options.onFinished?.();
        }, 400);
    };

    const tick = () => {
        if (progress > 100) {
            window.setTimeout(finish, 150);
            return;
        }

        const containerWidth = loadBar.offsetWidth;
        const ballWidth = redBall.offsetWidth;
        const maxPosition = containerWidth - ballWidth;
        const xPosition = (progress / 100) * maxPosition;

        const angle = (progress / 100) * Math.PI * 10;
        const amplitude = 10;
        const centerY = 25;

        const redY = centerY + Math.sin(angle) * amplitude;
        redBall.style.left = `${xPosition}px`;
        redBall.style.top = `${redY}px`;

        const blueY = centerY + Math.sin(angle + Math.PI) * amplitude;
        blueBall.style.left = `${xPosition}px`;
        blueBall.style.top = `${blueY}px`;

        createTrailPoint(loadBar, xPosition + ballWidth / 2, redY + ballWidth / 2, 'red');
        createTrailPoint(loadBar, xPosition + ballWidth / 2, blueY + ballWidth / 2, 'blue');

        const rotateAngle = (progress / 100) * 360 * 16;
        const scale = 1 + 0.2 * Math.sin(angle * 10);
        redBall.style.transform = `rotate(${rotateAngle}deg) scale(${scale})`;
        blueBall.style.transform = `rotate(${-rotateAngle}deg) scale(${scale})`;

        progressPercentage.textContent = `${Math.round(progress)}%`;

        progress += 1;
        window.setTimeout(tick, stepMs);
    };

    window.setTimeout(tick, 120);
}