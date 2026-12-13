/**
 * メタバース閲覧用: 仮想スティックと情報(i)ボタン
 */
(function (global) {
    'use strict';

    const MAX_RADIUS = 42;

    function isTouchPreferred() {
        return global.matchMedia('(pointer: coarse)').matches || global.innerWidth <= 900;
    }

    function createJoystickZone() {
        const zone = document.createElement('div');
        zone.className = 'mv-joystick-zone';
        zone.setAttribute('role', 'presentation');
        zone.innerHTML = '<div class="mv-joystick-base"></div><div class="mv-joystick-thumb"></div>';
        document.body.appendChild(zone);
        return zone;
    }

    function mountJoystick(options) {
        const zone = createJoystickZone();
        const thumb = zone.querySelector('.mv-joystick-thumb');
        let activePointer = null;
        let vector = { x: 0, y: 0 };
        const radius = options.radius || MAX_RADIUS;

        function setVector(nx, ny) {
            vector = { x: nx, y: ny };
            thumb.style.transform = `translate(${nx * radius}px, ${ny * radius}px)`;
            if (typeof options.onVector === 'function') {
                options.onVector(vector);
            }
        }

        function resetVector() {
            setVector(0, 0);
        }

        function updateFromPointer(clientX, clientY) {
            const rect = zone.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            let dx = clientX - cx;
            let dy = clientY - cy;
            const dist = Math.hypot(dx, dy);
            if (dist > radius) {
                dx = (dx / dist) * radius;
                dy = (dy / dist) * radius;
            }
            const normX = dx / radius;
            const normY = dy / radius;
            setVector(normX, normY);
        }

        zone.addEventListener('pointerdown', (event) => {
            if (activePointer !== null) return;
            activePointer = event.pointerId;
            zone.setPointerCapture(event.pointerId);
            updateFromPointer(event.clientX, event.clientY);
            event.preventDefault();
        });

        zone.addEventListener('pointermove', (event) => {
            if (event.pointerId !== activePointer) return;
            updateFromPointer(event.clientX, event.clientY);
            event.preventDefault();
        });

        function endPointer(event) {
            if (event.pointerId !== activePointer) return;
            activePointer = null;
            resetVector();
        }

        zone.addEventListener('pointerup', endPointer);
        zone.addEventListener('pointercancel', endPointer);

        function refreshVisibility() {
            const show = options.alwaysShow || isTouchPreferred();
            zone.classList.toggle('is-active', show);
            if (!show) resetVector();
        }

        refreshVisibility();
        global.addEventListener('resize', refreshVisibility);

        return {
            getVector: () => ({ ...vector }),
            reset: resetVector,
            refreshVisibility,
        };
    }

    function mountInfoFab(infoPanelId) {
        const panel = document.getElementById(infoPanelId);
        if (!panel) return;

        panel.classList.add('mv-info-managed');
        panel.classList.remove('mobile-active');

        const backdrop = document.createElement('div');
        backdrop.className = 'mv-info-backdrop';
        backdrop.addEventListener('click', () => closeInfo());
        document.body.appendChild(backdrop);

        const fab = document.createElement('button');
        fab.type = 'button';
        fab.className = 'mv-info-fab';
        fab.setAttribute('aria-label', '案内情報を表示');
        fab.setAttribute('aria-expanded', 'false');
        fab.textContent = 'i';
        fab.addEventListener('click', (event) => {
            event.stopPropagation();
            toggleInfo();
        });
        document.body.appendChild(fab);

        if (document.querySelector('.vr-button')) {
            document.body.classList.add('has-mv-vr-button');
        }

        function openInfo() {
            panel.classList.add('mv-info-open');
            backdrop.classList.add('is-visible');
            fab.setAttribute('aria-expanded', 'true');
            document.body.classList.add('mv-info-panel-open');
        }

        function closeInfo() {
            panel.classList.remove('mv-info-open');
            backdrop.classList.remove('is-visible');
            fab.setAttribute('aria-expanded', 'false');
            document.body.classList.remove('mv-info-panel-open');
        }

        function toggleInfo() {
            if (panel.classList.contains('mv-info-open')) closeInfo();
            else openInfo();
        }

        global.toggleInfo = toggleInfo;
        global.toggleMobileInfo = toggleInfo;
        closeInfo();

        return { openInfo, closeInfo, toggleInfo };
    }

    function bindStickToMovementFlags(flags, joystick) {
        const threshold = 0.22;
        const apply = () => {
            const { x, y } = joystick.getVector();
            flags.moveForward = y < -threshold;
            flags.moveBackward = y > threshold;
            flags.moveLeft = x < -threshold;
            flags.moveRight = x > threshold;
        };
        return mountJoystick({
            onVector: apply,
            alwaysShow: false,
        });
    }

    function mountAframeWalk(options) {
        const rig = document.querySelector(options.rigSelector || '#cameraRig');
        const camera = document.querySelector(options.cameraSelector || '#camera');
        const speed = options.speed || 0.09;

        const joystick = mountJoystick({
            alwaysShow: false,
            onVector: () => {},
        });

        function tick() {
            requestAnimationFrame(tick);
            if (!rig || !camera || (typeof options.enabled === 'function' && !options.enabled())) {
                return;
            }
            const { x, y } = joystick.getVector();
            if (Math.abs(x) < 0.08 && Math.abs(y) < 0.08) return;

            const yaw = camera.object3D.rotation.y;
            const forward = y * speed;
            const strafe = x * speed;
            const deltaX = Math.sin(yaw) * forward + Math.cos(yaw) * strafe;
            const deltaZ = Math.cos(yaw) * forward - Math.sin(yaw) * strafe;

            const pos = rig.object3D.position;
            pos.x += deltaX;
            pos.z += deltaZ;
        }

        requestAnimationFrame(tick);
        return joystick;
    }

    global.MetaverseTouchUI = {
        mountJoystick,
        mountInfoFab,
        bindStickToMovementFlags,
        mountAframeWalk,
        isTouchPreferred,
    };
})(window);