import * as THREE from 'three';

/*
 * Six procedural dishes, one per story chapter, all built from simple
 * Three.js shapes (no model files, no downloads). Every dish is a list of
 * "parts" so it can fly apart and come back together between chapters.
 *
 *   orange  -> burger         green  -> salad bowl
 *   red     -> spaghetti      yellow -> fried chicken
 *   brown   -> chocolate cake cream  -> pizza (made to be shared)
 */

export const DISH_ORDER = ['burger', 'salad', 'pasta', 'chicken', 'cake', 'pizza'];

function seeded(seed) {
    return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** Wobbles a geometry's surface for a crispy / meaty look. */
function bumpy(geo, amount, freq) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        const y = p.getY(i);
        const z = p.getZ(i);
        const n = Math.sin(x * freq) * Math.sin(y * freq * 1.3) * Math.sin(z * freq * 0.9) + 0.5 * Math.sin((x + z) * freq * 2.1);
        const f = 1 + amount * n;
        p.setXYZ(i, x * f, y * f, z * f);
    }
    geo.computeVertexNormals();
    return geo;
}

function makeKit() {
    const disposables = [];
    const track = (o) => (disposables.push(o), o);
    const cache = new Map();
    const mat = (color, roughness = 0.7, metalness = 0) => {
        const key = `${color}|${roughness}|${metalness}`;
        if (!cache.has(key)) cache.set(key, track(new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide })));
        return cache.get(key);
    };
    const mesh = (geo, material) => new THREE.Mesh(geo, material);
    return { disposables, track, mat, mesh };
}

// --- Burger -------------------------------------------------------------
function burger({ track, mat, mesh }) {
    const parts = [];
    let y = 0;
    const stack = (obj, h, centered) => {
        obj.position.y = y + (centered ? h / 2 : 0);
        y += h * 0.92;
        parts.push(obj);
    };

    const R = 1.55;
    stack(
        mesh(
            track(
                new THREE.LatheGeometry(
                    [[0.001, 0], [R * 0.95, 0], [R, 0.08], [R, 0.39], [R * 0.97, 0.45], [0.001, 0.45]].map(([a, b]) => new THREE.Vector2(a, b)),
                    64,
                ),
            ),
            mat('#d98a2b', 0.8),
        ),
        0.45,
        false,
    );

    const patty = track(new THREE.CylinderGeometry(1.58, 1.6, 0.42, 72, 6));
    bumpy(patty, 0.015, 9);
    stack(mesh(patty, mat('#5a2f1c', 0.95)), 0.42, true);

    const cheeseGeo = track(new THREE.BoxGeometry(2.5, 0.05, 2.5, 20, 1, 20));
    const cp = cheeseGeo.attributes.position;
    for (let i = 0; i < cp.count; i++) {
        const d = Math.hypot(cp.getX(i), cp.getZ(i));
        if (d > 1.3) cp.setY(i, cp.getY(i) - (d - 1.3) ** 2 * 0.7);
    }
    cheeseGeo.computeVertexNormals();
    const cheese = mesh(cheeseGeo, mat('#f5b301', 0.55));
    cheese.rotation.y = Math.PI / 4;
    stack(cheese, 0.05, true);

    const tomatoGeo = track(new THREE.CylinderGeometry(0.62, 0.62, 0.13, 40));
    const tomatoY = y + 0.065;
    for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + 0.3;
        const t = mesh(tomatoGeo, mat('#d63a1f', 0.45));
        t.position.set(Math.cos(a) * 0.72, tomatoY, Math.sin(a) * 0.72);
        parts.push(t);
    }
    y += 0.13 * 0.92;

    const lettuce = track(new THREE.CylinderGeometry(1.74, 1.74, 0.07, 160, 1));
    const lp = lettuce.attributes.position;
    for (let i = 0; i < lp.count; i++) {
        const x = lp.getX(i);
        const z = lp.getZ(i);
        const rad = Math.hypot(x, z);
        if (rad < 0.01) continue;
        const th = Math.atan2(z, x);
        const f = 1 + 0.045 * Math.sin(9 * th);
        lp.setX(i, x * f);
        lp.setZ(i, z * f);
        lp.setY(i, lp.getY(i) + 0.07 * Math.sin(13 * th) * (rad / 1.74));
    }
    lettuce.computeVertexNormals();
    stack(mesh(lettuce, mat('#6f9a22', 0.6)), 0.07, true);

    const H = 1.05;
    const TR = 1.6;
    const dome = (r) => 0.12 + (H - 0.12) * Math.pow(Math.max(0, 1 - (r / TR) ** 2), 0.45);
    const pts = [new THREE.Vector2(0.001, 0), new THREE.Vector2(TR * 0.96, 0), new THREE.Vector2(TR, 0.06), new THREE.Vector2(TR, 0.12)];
    for (let i = 1; i <= 24; i++) {
        const r = Math.max(0.001, TR * (1 - i / 24));
        pts.push(new THREE.Vector2(r, dome(r)));
    }
    const top = new THREE.Group();
    top.add(mesh(track(new THREE.LatheGeometry(pts, 64)), mat('#e08f2a', 0.7)));
    const seeds = new THREE.InstancedMesh(track(new THREE.SphereGeometry(1, 8, 6)), mat('#fff3d6', 0.6), 46);
    const dummy = new THREE.Object3D();
    const rand = seeded(7);
    for (let i = 0; i < seeds.count; i++) {
        const r = TR * 0.82 * Math.sqrt(rand());
        const th = rand() * Math.PI * 2;
        dummy.position.set(Math.cos(th) * r, dome(r) + 0.005, Math.sin(th) * r);
        dummy.rotation.set((r / TR) * 0.9, th, 0);
        dummy.scale.set(0.085, 0.032, 0.05);
        dummy.updateMatrix();
        seeds.setMatrixAt(i, dummy.matrix);
    }
    top.add(seeds);
    stack(top, H, false);

    return { parts };
}

// --- Salad bowl ---------------------------------------------------------
function salad({ track, mat, mesh }) {
    const parts = [];
    const rand = seeded(11);
    const bowlPts = [[0.001, 0], [0.75, 0], [0.8, 0.04], [1.25, 0.35], [1.6, 0.8], [1.72, 1.0], [1.66, 1.03], [1.5, 0.88], [1.15, 0.52], [0.7, 0.22], [0.001, 0.2]];
    parts.push(mesh(track(new THREE.LatheGeometry(bowlPts.map(([a, b]) => new THREE.Vector2(a, b)), 72)), mat('#f7f3ea', 0.35)));

    const leafGeo = track(new THREE.SphereGeometry(1, 18, 12));
    bumpy(leafGeo, 0.06, 6);
    const greens = ['#5f9e2f', '#7cb83a', '#3f7f2a', '#93c94a'];
    for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2 + rand() * 0.4;
        const r = 0.2 + rand() * 0.95;
        const leaf = mesh(leafGeo, mat(greens[k % greens.length], 0.6));
        leaf.scale.set(0.6, 0.13, 0.34);
        leaf.position.set(Math.cos(a) * r, 0.85 + rand() * 0.25, Math.sin(a) * r);
        leaf.rotation.set(rand() * 0.7 - 0.35, a + rand(), rand() * 0.7 - 0.35);
        parts.push(leaf);
    }

    const tomatoGeo = track(new THREE.SphereGeometry(0.2, 20, 14));
    for (let k = 0; k < 5; k++) {
        const a = rand() * Math.PI * 2;
        const r = 0.3 + rand() * 0.8;
        const t = mesh(tomatoGeo, mat('#e0321b', 0.35));
        t.position.set(Math.cos(a) * r, 1.15 + rand() * 0.1, Math.sin(a) * r);
        parts.push(t);
    }

    const cucGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 24));
    for (let k = 0; k < 5; k++) {
        const a = rand() * Math.PI * 2;
        const r = 0.2 + rand() * 0.9;
        const c = mesh(cucGeo, mat('#cfe8a9', 0.5));
        c.position.set(Math.cos(a) * r, 1.12 + rand() * 0.1, Math.sin(a) * r);
        c.rotation.set(rand() * 0.8 - 0.4, 0, rand() * 0.8 - 0.4);
        parts.push(c);
    }

    const croutonGeo = track(new THREE.BoxGeometry(0.2, 0.2, 0.2));
    for (let k = 0; k < 5; k++) {
        const a = rand() * Math.PI * 2;
        const r = 0.2 + rand() * 0.8;
        const c = mesh(croutonGeo, mat('#d9a441', 0.9));
        c.position.set(Math.cos(a) * r, 1.15, Math.sin(a) * r);
        c.rotation.set(rand() * 3, rand() * 3, rand() * 3);
        parts.push(c);
    }

    return { parts };
}

// --- Spaghetti with meatballs ------------------------------------------
function pasta({ track, mat, mesh }) {
    const parts = [];
    const rand = seeded(23);
    const platePts = [[0.001, 0], [1.2, 0], [1.3, 0.06], [1.95, 0.16], [2.0, 0.2], [1.9, 0.21], [1.25, 0.1], [0.001, 0.1]];
    parts.push(mesh(track(new THREE.LatheGeometry(platePts.map(([a, b]) => new THREE.Vector2(a, b)), 72)), mat('#fbfaf7', 0.3)));

    const noodle = mat('#f1c35c', 0.55);
    for (let n = 0; n < 3; n++) {
        const nest = new THREE.Group();
        for (let j = 0; j < 11; j++) {
            const R = 0.3 + rand() * 0.75;
            const t = mesh(track(new THREE.TorusGeometry(R, 0.035, 6, 56)), noodle);
            t.position.set((rand() - 0.5) * 0.3, 0.18 + j * 0.035 + n * 0.08, (rand() - 0.5) * 0.3);
            t.rotation.set(Math.PI / 2 + (rand() - 0.5) * 0.6, rand() * Math.PI, (rand() - 0.5) * 0.6);
            nest.add(t);
        }
        parts.push(nest);
    }

    const sauce = mesh(track(new THREE.SphereGeometry(0.75, 32, 16)), mat('#b8240f', 0.4));
    sauce.scale.set(1, 0.28, 1);
    sauce.position.y = 0.62;
    parts.push(sauce);

    const ballGeo = bumpy(track(new THREE.SphereGeometry(0.27, 24, 18)), 0.05, 14);
    [0, 2.1, 4.2].forEach((a) => {
        const b = mesh(ballGeo, mat('#6b3420', 0.9));
        b.position.set(Math.cos(a) * 0.42, 0.78, Math.sin(a) * 0.42);
        parts.push(b);
    });

    const leafGeo = track(new THREE.SphereGeometry(1, 14, 10));
    [[0.1, 0.4], [-0.2, -0.3]].forEach(([x, z], i) => {
        const l = mesh(leafGeo, mat('#2f7d32', 0.6));
        l.scale.set(0.24, 0.04, 0.13);
        l.position.set(x, 1.02, z);
        l.rotation.y = i * 1.7;
        parts.push(l);
    });

    return { parts };
}

// --- Fried chicken -----------------------------------------------------
function chicken({ track, mat, mesh }) {
    const parts = [];
    const board = mesh(track(new THREE.CylinderGeometry(1.95, 1.95, 0.16, 56)), mat('#c08a55', 0.85));
    board.position.y = 0.08;
    parts.push(board);

    const meatGeo = bumpy(track(new THREE.SphereGeometry(0.5, 36, 28)), 0.09, 11);
    const boneGeo = track(new THREE.CylinderGeometry(0.08, 0.1, 0.55, 14));
    const knobGeo = track(new THREE.SphereGeometry(0.11, 14, 10));
    const crust = mat('#c7741d', 0.95);
    const bone = mat('#f3ead8', 0.5);

    const drum = () => {
        const g = new THREE.Group();
        const m = mesh(meatGeo, crust);
        m.scale.set(1, 1.45, 1);
        g.add(m);
        const b = mesh(boneGeo, bone);
        b.position.y = 0.92;
        g.add(b);
        [-0.07, 0.07].forEach((x) => {
            const k = mesh(knobGeo, bone);
            k.position.set(x, 1.2, 0);
            g.add(k);
        });
        return g;
    };

    [
        [-0.75, 0.62, 0.35, 0.4],
        [0.65, 0.62, 0.45, -2.3],
        [0.05, 0.66, -0.6, 1.4],
    ].forEach(([x, y, z, ry]) => {
        const d = drum();
        d.position.set(x, y, z);
        d.rotation.set(0, ry, Math.PI / 2 - 0.25);
        parts.push(d);
    });

    const dip = mesh(track(new THREE.CylinderGeometry(0.36, 0.28, 0.26, 32)), mat('#ffffff', 0.4));
    dip.position.set(1.15, 0.29, -0.85);
    parts.push(dip);
    const dipSauce = mesh(track(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 32)), mat('#d8452a', 0.3));
    dipSauce.position.set(1.15, 0.41, -0.85);
    parts.push(dipSauce);

    return { parts };
}

// --- Chocolate cake ----------------------------------------------------
function cake({ track, mat, mesh }) {
    const parts = [];
    const stand = new THREE.Group();
    const plate = mesh(track(new THREE.CylinderGeometry(1.75, 1.75, 0.08, 56)), mat('#fbfaf7', 0.3));
    stand.add(plate);
    const stem = mesh(track(new THREE.CylinderGeometry(0.3, 0.5, 0.5, 28)), mat('#fbfaf7', 0.3));
    stem.position.y = -0.29;
    stand.add(stem);
    parts.push(stand);

    const sponge = mat('#4a2516', 0.9);
    const layerGeo = track(new THREE.CylinderGeometry(1.3, 1.3, 0.55, 64));
    const bottom = mesh(layerGeo, sponge);
    bottom.position.y = 0.32;
    parts.push(bottom);
    const filling = mesh(track(new THREE.CylinderGeometry(1.27, 1.27, 0.12, 64)), mat('#f3e3cc', 0.6));
    filling.position.y = 0.65;
    parts.push(filling);
    const topLayer = mesh(layerGeo, sponge);
    topLayer.position.y = 0.98;
    parts.push(topLayer);
    const frosting = mesh(track(new THREE.CylinderGeometry(1.34, 1.34, 0.1, 64)), mat('#2e150b', 0.35));
    frosting.position.y = 1.3;
    parts.push(frosting);

    const rand = seeded(31);
    for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        const len = 0.12 + rand() * 0.3;
        const drip = mesh(track(new THREE.CapsuleGeometry(0.07, len, 4, 10)), mat('#2e150b', 0.35));
        drip.position.set(Math.cos(a) * 1.31, 1.22 - len / 2, Math.sin(a) * 1.31);
        parts.push(drip);
    }

    const dollopGeo = track(new THREE.SphereGeometry(0.16, 16, 12));
    for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const d = mesh(dollopGeo, mat('#fff8ef', 0.5));
        d.scale.y = 1.25;
        d.position.set(Math.cos(a) * 0.95, 1.46, Math.sin(a) * 0.95);
        parts.push(d);
    }

    const cherry = new THREE.Group();
    const berry = mesh(track(new THREE.SphereGeometry(0.24, 24, 18)), mat('#b3122e', 0.25));
    cherry.add(berry);
    const stalk = mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 8)), mat('#4f6b1f', 0.6));
    stalk.position.set(0.06, 0.32, 0);
    stalk.rotation.z = -0.3;
    cherry.add(stalk);
    cherry.position.y = 1.6;
    parts.push(cherry);

    return { parts };
}

// --- Pizza (one slice pulled out: made to be shared) ------------------
function pizza({ track, mat, mesh }) {
    const parts = [];
    const rand = seeded(43);
    const slices = 8;
    const gap = 0.025;
    const len = (Math.PI * 2) / slices - gap;
    const dough = mat('#e9bd73', 0.8);
    const sauce = mat('#c0391b', 0.5);
    const cheese = mat('#f7d774', 0.45);
    const crust = mat('#d9963f', 0.8);
    const pep = mat('#a52a1a', 0.55);
    const basil = mat('#2f7d32', 0.6);
    const pepGeo = track(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 24));
    const leafGeo = track(new THREE.SphereGeometry(1, 12, 8));

    for (let k = 0; k < slices; k++) {
        const ts = k * (len + gap);
        const mid = ts + len / 2;
        const g = new THREE.Group();

        g.add(mesh(track(new THREE.CylinderGeometry(1.8, 1.8, 0.1, 18, 1, false, ts, len)), dough));
        const s = mesh(track(new THREE.CylinderGeometry(1.62, 1.62, 0.03, 18, 1, false, ts, len)), sauce);
        s.position.y = 0.065;
        g.add(s);
        const c = mesh(track(new THREE.CylinderGeometry(1.58, 1.58, 0.03, 18, 1, false, ts, len)), cheese);
        c.position.y = 0.085;
        g.add(c);

        // Crust: a torus arc lined up with the slice (cylinder angle 0 = +z).
        const arcHolder = new THREE.Group();
        arcHolder.rotation.x = -Math.PI / 2;
        arcHolder.position.y = 0.06;
        const arc = mesh(track(new THREE.TorusGeometry(1.74, 0.13, 10, 14, len)), crust);
        arc.rotation.z = ts - Math.PI / 2;
        arcHolder.add(arc);
        g.add(arcHolder);

        [0.7, 1.25].forEach((r, i) => {
            const p = mesh(pepGeo, pep);
            const a = mid + (i ? 0.08 : -0.1);
            p.position.set(Math.sin(a) * r, 0.11, Math.cos(a) * r);
            g.add(p);
        });
        if (k % 2 === 0) {
            const l = mesh(leafGeo, basil);
            l.scale.set(0.16, 0.03, 0.09);
            l.position.set(Math.sin(mid + 0.2) * 1.0, 0.12, Math.cos(mid + 0.2) * 1.0);
            l.rotation.y = rand() * 3;
            g.add(l);
        }

        if (k === 0) g.position.set(Math.sin(mid) * 0.4, 0.06, Math.cos(mid) * 0.4);
        parts.push(g);
    }

    return { parts, tilt: 0.42 };
}

const BUILDERS = { burger, salad, pasta, chicken, cake, pizza };

/**
 * Builds every dish, centres it, and scales it to the same size.
 * Returns { dishes: [{ name, root, parts, halfHeight }], dispose }.
 */
export function buildDishes() {
    const kit = makeKit();
    const box = new THREE.Box3();
    const size = new THREE.Vector3();
    const centre = new THREE.Vector3();

    const dishes = DISH_ORDER.map((name) => {
        const { parts, tilt = 0 } = BUILDERS[name](kit);
        const inner = new THREE.Group();
        parts.forEach((p) => inner.add(p));
        inner.rotation.x = tilt;

        const root = new THREE.Group();
        root.add(inner);
        root.updateMatrixWorld(true);
        box.setFromObject(root);
        box.getSize(size);
        box.getCenter(centre);
        const s = 3.3 / Math.max(size.x, size.z, size.y * 1.25);
        inner.position.set(-centre.x, -centre.y, -centre.z);
        const holder = new THREE.Group();
        holder.add(root);
        root.scale.setScalar(s);

        // Remember where every part belongs, and a direction to fly off in.
        const rand = seeded(97 + name.length);
        parts.forEach((p) => {
            const dir = p.position.clone();
            dir.y += 0.6;
            if (dir.lengthSq() < 0.01) dir.set(rand() - 0.5, 1, rand() - 0.5);
            dir.normalize().add(new THREE.Vector3(rand() - 0.5, rand() * 0.5, rand() - 0.5).multiplyScalar(0.6)).normalize();
            p.userData.home = { pos: p.position.clone(), rot: p.rotation.clone(), scale: p.scale.clone() };
            p.userData.fly = { dir, spin: new THREE.Vector3(rand() * 6 - 3, rand() * 6 - 3, rand() * 6 - 3) };
        });

        holder.visible = false;
        return { name, root: holder, parts, halfHeight: (size.y * s) / 2 };
    });

    return {
        dishes,
        dispose: () => kit.disposables.forEach((d) => d.dispose?.()),
    };
}

/**
 * Moves every part between "assembled" (a = 0) and "flown apart" (a = 1).
 */
export function setScatter(dish, a, distance = 3.2) {
    dish.parts.forEach((p) => {
        const { home, fly } = p.userData;
        p.position.copy(home.pos).addScaledVector(fly.dir, a * a * distance);
        p.rotation.set(home.rot.x + fly.spin.x * a, home.rot.y + fly.spin.y * a, home.rot.z + fly.spin.z * a);
        const k = Math.max(0.0001, 1 - a);
        p.scale.set(home.scale.x * k, home.scale.y * k, home.scale.z * k);
    });
}

/**
 * Same, but staggered over time so parts leave / arrive one after another.
 * reverse = false: flying apart; reverse = true: coming together.
 */
export function setScatterStaggered(dish, t, duration, delayStep, ease, reverse = false) {
    const n = dish.parts.length;
    dish.parts.forEach((p, i) => {
        // Leaving: top parts go first. Arriving: the base lands first.
        const order = reverse ? i : n - 1 - i;
        const local = Math.min(1, Math.max(0, (t - order * delayStep) / duration));
        const a = ease(local);
        const { home, fly } = p.userData;
        const v = reverse ? 1 - a : a; // reverse = assembling
        p.position.copy(home.pos).addScaledVector(fly.dir, v * v * 3.2);
        p.rotation.set(home.rot.x + fly.spin.x * v, home.rot.y + fly.spin.y * v, home.rot.z + fly.spin.z * v);
        const k = Math.max(0.0001, 1 - v);
        p.scale.set(home.scale.x * k, home.scale.y * k, home.scale.z * k);
    });
}
