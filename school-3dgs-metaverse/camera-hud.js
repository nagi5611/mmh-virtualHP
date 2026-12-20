/** iframe 内 PlayCanvas app からカメラ状態を読み取りフッターに反映 */

/**
 * @param {number} value
 * @param {number} digits
 */
function formatNum(value, digits = 2) {
    if (!Number.isFinite(value)) {
        return '—';
    }
    return value.toFixed(digits);
}

/**
 * @param {number[]} values
 */
function formatVec3(values) {
    return values.map((value) => formatNum(value)).join(', ');
}

/**
 * @param {Window | null} iframeWindow
 */
function readCameraSnapshot(iframeWindow) {
    const app = iframeWindow?.app;
    if (!app?.root) {
        return null;
    }

    const cameraComponent = app.root.findComponent('camera');
    const cameraEntity = cameraComponent?.entity;
    if (!cameraEntity) {
        return null;
    }

    const position = cameraEntity.getPosition();
    const forward = cameraEntity.forward;
    const lookX = position.x + forward.x * 2;
    const lookY = position.y + forward.y * 2;
    const lookZ = position.z + forward.z * 2;
    const fov = cameraEntity.camera?.fov;

    return {
        position: [position.x, position.y, position.z],
        target: [lookX, lookY, lookZ],
        fov,
    };
}

/**
 * @param {HTMLIFrameElement} frame
 * @param {HTMLElement | null} labelEl
 */
export function startCameraHud(frame, labelEl) {
    if (!labelEl) {
        return () => {};
    }

    let stopped = false;

    const tick = () => {
        if (stopped) {
            return;
        }

        const snapshot = readCameraSnapshot(frame.contentWindow);
        if (snapshot) {
            labelEl.textContent =
                `位置 position: [${formatVec3(snapshot.position)}] / 向き target: [${formatVec3(snapshot.target)}] / 視野角 fov: ${formatNum(snapshot.fov, 1)}`;
        }

        window.requestAnimationFrame(tick);
    };

    frame.addEventListener('load', () => {
        window.requestAnimationFrame(tick);
    });

    if (frame.contentDocument?.readyState === 'complete') {
        window.requestAnimationFrame(tick);
    }

    return () => {
        stopped = true;
    };
}