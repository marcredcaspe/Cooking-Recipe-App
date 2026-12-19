import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { buildDishes, setScatter, setScatterStaggered } from './dishes';

/*
 * The floating 3D dish beside the story text (Three.js).
 * Each chapter has its own dish. When the chapter changes, the current
 * dish flies apart piece by piece and the next one assembles in its place
 * while the whole plate glides to the side the text leaves free.
 *
 * The page drives it through `stateRef`:
 *   { index, align: 'left'|'right'|'center', progress, follow, visible, dirty }
 * Accessibility: the canvas is decorative (aria-hidden). With "reduce
 * motion" or the Pause button there is no spinning, bobbing or flying
 * apart: dishes simply swap and moves snap into place.
 */

const OUT = 0.5; // seconds for one part to fly away
const IN = 0.75; // seconds for one part to land
const STEP = 0.018; // delay between parts

const easeIn = (x) => x * x * x;
const easeOutBack = (x) => {
    const c1 = 1.5;
    const c3 = c1 + 1;
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
};
const lerp = (a, b, k) => a + (b - a) * k;

function shadowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    // Tinted brown instead of black so the shadow reads as shade on every chapter colour.
    g.addColorStop(0, 'rgba(70,35,0,0.4)');
    g.addColorStop(1, 'rgba(70,35,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
}

export default function Food3D({ stateRef, paused = false, reducedMotion = false, onFail }) {
    const hostRef = useRef(null);
    const pausedRef = useRef(paused);
    const reducedRef = useRef(reducedMotion);

    useEffect(() => {
        pausedRef.current = paused;
        reducedRef.current = reducedMotion;
        if (stateRef.current) stateRef.current.dirty = true;
    }, [paused, reducedMotion, stateRef]);

    useEffect(() => {
        const host = hostRef.current;
        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
        } catch {
            onFail?.();
            return undefined;
        }

        // Keep the story at 24 fps or more: start sharp, and if a slow laptop can't keep up,
        // lower the pixel ratio step by step (see the frame-rate check in frame()).
        let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
        const MIN_PIXEL_RATIO = 0.75;
        renderer.setPixelRatio(pixelRatio);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        const canvas = renderer.domElement;
        canvas.setAttribute('aria-hidden', 'true');
        Object.assign(canvas.style, { display: 'block', width: '100%', height: '100%' });
        host.appendChild(canvas);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
        camera.position.set(0, 1.4, 9);
        camera.lookAt(0, 0.2, 0);

        scene.add(new THREE.HemisphereLight(0xfff4e0, 0x6b4a2a, 1.3));
        const key = new THREE.DirectionalLight(0xffffff, 2.3);
        key.position.set(4, 6, 5);
        scene.add(key);
        const fill = new THREE.DirectionalLight(0xffe0c0, 0.8);
        fill.position.set(-5, 2, -3);
        scene.add(fill);

        const { dishes, dispose } = buildDishes();
        const rig = new THREE.Group(); // layout: position + size
        const spin = new THREE.Group(); // animation: rotation
        dishes.forEach((d) => spin.add(d.root));
        rig.add(spin);
        scene.add(rig);

        const shadowTex = shadowTexture();
        const shadowGeo = new THREE.PlaneGeometry(4.2, 4.2);
        const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
        const shadow = new THREE.Mesh(shadowGeo, shadowMat);
        shadow.rotation.x = -Math.PI / 2;
        scene.add(shadow);

        const resize = () => {
            const w = host.clientWidth;
            const h = host.clientHeight;
            renderer.setSize(w, h, false);
            camera.aspect = w / Math.max(h, 1);
            camera.updateProjectionMatrix();
            if (stateRef.current) stateRef.current.dirty = true;
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(host);

        // Which dish is on screen, and any change in progress.
        let shown = stateRef.current?.index ?? 0;
        dishes[shown].root.visible = true;
        setScatter(dishes[shown], 0);
        let swap = null; // { from, to, t }

        const current = { x: 0, y: 0, scale: 0.001 };
        const clock = new THREE.Clock();
        let t = 0;
        let raf = 0;
        let first = true;
        let fpsTime = 0;
        let fpsFrames = 0;

        const instantSwap = (to) => {
            dishes.forEach((d, i) => {
                d.root.visible = i === to;
                setScatter(d, 0);
            });
            shown = to;
            swap = null;
        };

        const frame = () => {
            raf = requestAnimationFrame(frame);
            if (document.hidden) return;

            const raw = clock.getDelta();
            const dt = Math.min(raw, 0.05);
            const s = stateRef.current ?? {};
            const still = pausedRef.current || reducedRef.current;
            const target = s.index ?? 0;

            if (still && !s.dirty && !first && !swap) return;
            if (!s.visible && !s.dirty && current.scale < 0.01 && !swap) return;
            s.dirty = false;
            if (!still) t += dt;

            // ---- Dish swap: fly apart, then assemble the next one ----
            if (still) {
                if (target !== shown || swap) instantSwap(target);
            } else if (!swap && target !== shown) {
                swap = { from: shown, to: target, t: 0 };
            }

            if (swap) {
                swap.t += dt;
                const from = dishes[swap.from];
                const outTotal = OUT + STEP * (from.parts.length - 1);
                if (swap.t < outTotal) {
                    setScatterStaggered(from, swap.t, OUT, STEP, easeIn, false);
                } else {
                    from.root.visible = false;
                    setScatter(from, 0);
                    // If the user scrolled on while the old dish was leaving,
                    // assemble the newest chapter's dish instead.
                    if (!swap.arriving) {
                        swap.to = target;
                        swap.arriving = true;
                    }
                    const to = dishes[swap.to];
                    to.root.visible = true;
                    const tin = swap.t - outTotal;
                    const inTotal = IN + STEP * (to.parts.length - 1);
                    setScatterStaggered(to, tin, IN, STEP, easeOutBack, true);
                    if (tin >= inTotal) {
                        setScatter(to, 0);
                        shown = swap.to;
                        swap = null; // a newer chapter (if any) starts on the next frame
                    }
                }
            }

            // ---- Layout: glide to the free side of the text ----
            const dist = camera.position.length();
            const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
            const visW = visH * camera.aspect;
            const compact = camera.aspect < 0.85;

            let tx = 0;
            let ty = 0;
            let ts = Math.min(0.9, visW / 10);
            if (compact) {
                ty = visH * 0.24;
                ts = Math.min(0.6, visW / 6.5);
            } else if (s.align === 'left') {
                tx = visW * 0.24;
            } else if (s.align === 'right') {
                tx = -visW * 0.24;
            } else {
                ty = visH * 0.15;
                ts *= 0.85;
            }
            const active = dishes[swap ? (swap.arriving ? swap.to : swap.from) : shown];
            ts = Math.min(ts, (visH * (compact ? 0.36 : 0.6)) / (active.halfHeight * 2));
            if (!s.visible) ts = 0.001;

            const k = still || first ? 1 : 1 - Math.exp(-dt * 3.2);
            current.x = lerp(current.x, tx, k);
            current.y = lerp(current.y, ty, k);
            current.scale = lerp(current.scale, ts, still || first ? 1 : 1 - Math.exp(-dt * 4));

            const bob = still ? 0 : Math.sin(t * 1.3) * 0.08;
            const followY = compact ? 0 : -(s.follow ?? 0) * visH;
            rig.position.set(current.x, current.y + bob + followY, 0);
            rig.scale.setScalar(current.scale);

            const rotation = still ? -0.55 + target * 0.5 : t * 0.35 + (s.progress ?? 0) * Math.PI * 2;
            spin.rotation.set(0.3 + (still ? 0 : Math.sin(t * 0.7) * 0.05), rotation, 0);

            shadow.position.set(current.x, current.y + followY - (active.halfHeight + 0.05) * current.scale - 0.02, 0);
            shadow.scale.setScalar(current.scale);
            shadowMat.opacity = swap ? 0.5 : 1;

            renderer.render(scene, camera);
            first = false;

            // Frame-rate check while the dish is animating. Gaps over 0.25 s (tab switch,
            // scroll jank) are ignored. Below 28 fps, drop the pixel ratio a step.
            if (!still && raw < 0.25) {
                fpsTime += raw;
                fpsFrames += 1;
                if (fpsTime >= 1.5) {
                    if (fpsFrames / fpsTime < 28 && pixelRatio > MIN_PIXEL_RATIO) {
                        pixelRatio = Math.max(MIN_PIXEL_RATIO, pixelRatio - 0.25);
                        renderer.setPixelRatio(pixelRatio);
                        resize();
                    }
                    fpsTime = 0;
                    fpsFrames = 0;
                }
            }
        };
        frame();

        const onContextLost = (e) => {
            e.preventDefault();
            onFail?.();
        };
        canvas.addEventListener('webglcontextlost', onContextLost);

        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            canvas.removeEventListener('webglcontextlost', onContextLost);
            dispose();
            shadowGeo.dispose();
            shadowMat.dispose();
            shadowTex.dispose();
            renderer.dispose();
            canvas.remove();
        };
    }, [stateRef, onFail]);

    return <div ref={hostRef} className="size-full" />;
}
