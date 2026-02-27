// ═══════════════════════════════════════════════════════════
//  Avatar3D.js — Cartoon Toon Avatar System
//  8 Kenney CC0 characters • MeshToonMaterial Cel-Shader
//  Ink outlines • Bouncy cartoon physics • Mouse look-at
// ═══════════════════════════════════════════════════════════
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ── Character manifest ─────────────────────────────────────
// Local GLBs in /assets/models/characters/ (Kenney CC0)
const CHAR = './assets/models/characters/';

const TARGET_HEIGHT = 2.4;
const SWITCH_INTERVAL = 45_000;   // 45s carousel
const WALKOUT_MS = 1100;
const WALKIN_MS = 1100;

// Subway Surfers-inspired colour palettes per character
// Each entry: vibrant toon color to tint the skin/outfit
const AVATARS = [
    { name: 'Survivor F', url: CHAR + 'survivorFemaleA.glb', rotY: -0.18, color: 0xff6b35, accentColor: 0x4ecdc4 },
    { name: 'Survivor M', url: CHAR + 'survivorMaleB.glb', rotY: -0.20, color: 0x6c5ce7, accentColor: 0xfdcb6e },
    { name: 'Zombie A', url: CHAR + 'zombieA.glb', rotY: -0.16, color: 0x00b894, accentColor: 0xff7675 },
    { name: 'Zombie C', url: CHAR + 'zombieC.glb', rotY: -0.22, color: 0xe17055, accentColor: 0x74b9ff },
    { name: 'Human F', url: CHAR + 'humanFemaleA.glb', rotY: -0.18, color: 0xfd79a8, accentColor: 0x55efc4 },
    { name: 'Human M', url: CHAR + 'humanMaleA.glb', rotY: -0.20, color: 0x0984e3, accentColor: 0xffeaa7 },
    { name: 'Zombie F', url: CHAR + 'zombieFemaleA.glb', rotY: -0.17, color: 0xa29bfe, accentColor: 0xd63031 },
    { name: 'Zombie MaleA', url: CHAR + 'zombieMaleA.glb', rotY: -0.21, color: 0x00cec9, accentColor: 0xe84393 },
];

// ── Toon gradient ramp texture (3-step cel-shade) ──────────
function makeToonGradient() {
    const size = 4;
    const data = new Uint8Array(size * 4);
    // Step 0: dark shadow
    data[0] = 60; data[1] = 50; data[2] = 80; data[3] = 255;
    // Step 1: mid tone
    data[4] = 155; data[5] = 145; data[6] = 170; data[7] = 255;
    // Step 2: lit
    data[8] = 240; data[9] = 235; data[10] = 255; data[11] = 255;
    // Step 3: highlight
    data[12] = 255; data[13] = 255; data[14] = 255; data[15] = 255;
    const tex = new THREE.DataTexture(data, size, 1);
    tex.needsUpdate = true;
    return tex;
}

// ── Spring-damper ──────────────────────────────────────────
function makeSpring(stiffness = 30, damping = 5.5) {
    return {
        value: 0, vel: 0,
        impulse(v) { this.vel += v; },
        update(target, dt) {
            const f = (target - this.value) * stiffness - this.vel * damping;
            this.vel += f * dt;
            this.value += this.vel * dt;
            return this.value;
        }
    };
}

// ── Bone-map (Kenney uses clean bone names) ────────────────
function buildBoneMap(root) {
    const map = {};
    root.traverse(n => {
        if (!n.isBone && n.type !== 'Bone') return;
        const lo = n.name.toLowerCase().replace(/[_\s]/g, '');
        if (!map.rightUpperArm && /rightarm|rightshoulder|upperarmr/.test(lo)) map.rightUpperArm = n;
        if (!map.rightForeArm && /rightforearm|rightlower|forearmr/.test(lo)) map.rightForeArm = n;
        if (!map.leftUpperArm && /leftarm|leftshoulder|upperarml/.test(lo)) map.leftUpperArm = n;
        if (!map.leftForeArm && /leftforearm|leftlower|forearml/.test(lo)) map.leftForeArm = n;
        if (!map.head && /^head$/.test(lo)) map.head = n;
        if (!map.neck && /^neck/.test(lo)) map.neck = n;
        if (!map.spine && /^(spine|chest|torso)/.test(lo)) map.spine = n;
        if (!map.hips && /^(hips|pelvis)/.test(lo)) map.hips = n;
    });
    return map;
}

// ── Normalize height ───────────────────────────────────────
function normaliseHeight(root) {
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3(); box.getSize(size);
    if (size.y < 0.001) return 0;
    const s = TARGET_HEIGHT / size.y;
    root.scale.setScalar(s);
    root.updateMatrixWorld(true);
    return new THREE.Box3().setFromObject(root).min.y;
}

// ── Create cartoon outline mesh ────────────────────────────
// "Double render" technique: slightly scaled-up back-face mesh in solid black
// IMPORTANT: Collect meshes FIRST, then add children AFTER traverse to avoid
// infinite recursion (traverse visits newly added children on the same pass).
function addOutline(root) {
    const outlineMat = new THREE.MeshBasicMaterial({
        color: 0x000000,
        side: THREE.BackSide,
    });

    const toAdd = [];
    root.traverse(n => {
        if (!n.isMesh || !n.geometry || n.name === '__outline__') return;
        toAdd.push(n);
    });

    toAdd.forEach(n => {
        const outlineMesh = new THREE.Mesh(n.geometry, outlineMat.clone());
        outlineMesh.scale.setScalar(1.055);
        outlineMesh.name = '__outline__';
        n.add(outlineMesh);
    });
}


// ── Apply toon material to all meshes in scene ────────────
function applyToonMaterial(root, primaryColor, gradientMap) {
    root.traverse(n => {
        if (!n.isMesh) return;

        const mats = Array.isArray(n.material) ? n.material : [n.material];
        const newMats = mats.map(m => {
            // Use existing map (skin texture) if available
            const existingMap = m && m.map ? m.map : null;
            const toon = new THREE.MeshToonMaterial({
                color: new THREE.Color(primaryColor),
                gradientMap,
                map: existingMap,
            });
            // If there's a skin texture, let it drive color (don't override with flat color)
            if (existingMap) {
                toon.color.set(0xffffff); // white so texture shows through
            }
            toon.envMapIntensity = 0; // toon doesn't use env
            return toon;
        });

        n.material = newMats.length === 1 ? newMats[0] : newMats;
        n.castShadow = true;
        n.receiveShadow = true;
    });
}

// ── Read active --theme-primary from CSS ──────────────────
function getThemeColor() {
    const raw = getComputedStyle(document.documentElement)
        .getPropertyValue('--theme-primary').trim();
    return raw || '#007AFF'; // fallback: Apple Blue
}

// ── Live-update toon colors on all loaded entries ──────────
function updateToonColors(hexStr) {
    if (!_interactionRef) return;
    const col = new THREE.Color(hexStr);
    _interactionRef.loaded.forEach(entry => {
        if (!entry) return;
        entry.root.traverse(n => {
            if (!n.isMesh) return;
            const mats = Array.isArray(n.material) ? n.material : [n.material];
            mats.forEach(m => {
                if (m && m.isMeshToonMaterial && !m.map) {
                    // Only tint meshes with no skin texture (clothing/accessories)
                    m.color.copy(col);
                    m.needsUpdate = true;
                }
            });
        });
    });
}

// ── Module state ───────────────────────────────────────────
let renderer = null;
let animId = null;
let _interactionRef = null;
let startGreetingPublic = () => { };

const _mouse = { nx: 0, ny: 0 };

export function triggerAvatarWave() {
    if (!_interactionRef) return;
    const cur = _interactionRef.loaded[_interactionRef.currentRef.value];
    if (cur) startGreetingPublic(cur);
}
export function setAvatarHoverState(isHovering) {
    if (_interactionRef) _interactionRef.isHovering = isHovering;
}
export function setAvatarMouseTarget(nx, ny) {
    _mouse.nx = nx; _mouse.ny = ny;
}
export function destroyAvatar() {
    if (animId) { cancelAnimationFrame(animId); animId = null; }
    if (renderer) { renderer.dispose(); renderer = null; }
    if (destroyAvatar._cleanup) { destroyAvatar._cleanup(); destroyAvatar._cleanup = null; }
    _interactionRef = null;
}

// ═══════════════════════════════════════════════════════════
export function initAvatar(canvas) {
    if (!canvas) return;
    destroyAvatar();

    const w = canvas.offsetWidth || 300;
    const h = canvas.offsetHeight || 420;

    // ── Scene ──────────────────────────────────────────────
    const scene = new THREE.Scene();

    // ── Camera ─────────────────────────────────────────────
    const camera = new THREE.PerspectiveCamera(30, w / h, 0.1, 60);
    camera.position.set(0, 1.0, 6.5);
    camera.lookAt(0, 0.9, 0);

    // ── Renderer — Apple-compatible toon quality ───────────
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // ACESFilmic at lowered exposure so avatar tonality matches
    // the soft glassmorphism panels around it
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    // ── Lighting — matches Apple design system palette ─────
    // Soft white key (not harsh cinema — matches frosted glass feel)
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
    keyLight.position.set(5, 10, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.001;
    scene.add(keyLight);

    // Cool blue fill (matches --accent-blue: #007AFF)
    const fillL = new THREE.DirectionalLight(0x007AFF, 0.6);
    fillL.position.set(-5, 3, -2);
    scene.add(fillL);
    // Warm rim from front-bottom (frosted glass bounce)
    const rimL = new THREE.DirectionalLight(0xffffff, 0.9);
    rimL.position.set(2, -1, 6);
    scene.add(rimL);
    // Soft neutral ambient
    scene.add(new THREE.AmbientLight(0xf0f4f8, 1.4));

    // ── Theme color — reads CSS --theme-primary live ───────
    let _themeColor = getThemeColor();
    // MutationObserver: when data-theme changes, update materials
    const _themeObserver = new MutationObserver(() => {
        _themeColor = getThemeColor();
        updateToonColors(_themeColor);
        // Sync fill light hue with theme primary
        fillL.color.set(_themeColor);
    });
    _themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    // Store cleanup
    const _prevCleanup = destroyAvatar._cleanup;
    destroyAvatar._cleanup = () => {
        _themeObserver.disconnect();
        if (_prevCleanup) _prevCleanup();
    };

    // ── Gradient map for toon shading ─────────────────────
    const gradientMap = makeToonGradient();

    // ── State ──────────────────────────────────────────────
    const loaded = [];
    let current = 0;
    let phase = 'idle';
    const currentRef = { value: 0 };
    _interactionRef = { loaded, currentRef, isHovering: false };

    const slideOut = { pos: 0, vel: 0 };
    const slideIn = { pos: -9, vel: 0 };
    const clock = new THREE.Clock();
    const loader = new GLTFLoader();

    // ── Init per-entry state ───────────────────────────────
    function initEntryState(entry) {
        entry.bones = buildBoneMap(entry.root);
        entry.springs = {
            headYaw: makeSpring(16, 4.0),
            headPitch: makeSpring(13, 3.8),
            bodySwayZ: makeSpring(18, 4.5),
            shoulderZ: makeSpring(28, 5.5),
            elbowFlap: makeSpring(45, 7.0),
        };
        entry.animState = 'greeting';
        entry.greetStart = null;
        entry.actionTimer = 0;

        const b = entry.bones;
        if (b.rightUpperArm) entry.bindRUArm = b.rightUpperArm.quaternion.clone();
        if (b.rightForeArm) entry.bindRFArm = b.rightForeArm.quaternion.clone();
        if (b.head) entry.bindHead = b.head.quaternion.clone();
    }

    // ── Find animation clip by name OR index ───────────────
    // Kenney NLA clips have auto-generated names; use index fallback
    function getAction(entry, idx) {
        const keys = Object.keys(entry.actions);
        if (!keys.length) return null;
        return entry.actions[keys[idx % keys.length]] || null;
    }

    function playIdx(entry, idx, { once = false, speed = 1 } = {}) {
        const a = getAction(entry, idx);
        if (!a) return;
        a.reset().setEffectiveTimeScale(speed);
        if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
        a.play();
    }

    // ── Greeting (procedural wave) ─────────────────────────
    function startGreeting(entry) {
        entry.animState = 'greeting';
        entry.greetStart = null;
        // Apply velocity impulse to shoulder spring (snappy cartoon snap)
        entry.springs.shoulderZ.impulse(-2.2);
        playIdx(entry, 0, { speed: 0.85 }); // idle clip as base
    }
    startGreetingPublic = startGreeting;

    function startIdle(entry) {
        entry.animState = 'idle';
        entry.actionTimer = 14 + Math.random() * 16;
        playIdx(entry, 0, { speed: 0.9 });
    }

    // ── Procedural animation helpers ───────────────────────
    const _eu = new THREE.Euler();
    const _q = new THREE.Quaternion();

    function applyCartoonWave(entry, t, alpha) {
        const { bones, springs } = entry;
        if (!bones.rightUpperArm) return;

        // Shoulder: spring-driven raise
        const szVal = springs.shoulderZ.update(-Math.PI * 0.52, 0.016);
        _eu.set(0, 0, szVal);
        _q.setFromEuler(_eu);
        bones.rightUpperArm.quaternion.slerp(_q, Math.min(alpha * 0.25 + 0.08, 0.32));

        // Forearm: energetic flap
        if (bones.rightForeArm) {
            const flapT = Math.sin(t * 7.5) * 0.7 + Math.sin(t * 3.8) * 0.2;
            springs.elbowFlap.update(flapT, 0.016);
            _eu.set(0, springs.elbowFlap.value, 0);
            _q.setFromEuler(_eu);
            bones.rightForeArm.quaternion.slerp(_q, 0.25);
        }
    }

    function relaxWave(entry, speed = 0.075) {
        const { bones } = entry;
        if (bones.rightUpperArm && entry.bindRUArm)
            bones.rightUpperArm.quaternion.slerp(entry.bindRUArm, speed);
        if (bones.rightForeArm && entry.bindRFArm)
            bones.rightForeArm.quaternion.slerp(entry.bindRFArm, speed);
    }

    function applyHeadLook(entry, dt, isHovering) {
        const { bones, springs } = entry;
        const target = bones.head || bones.neck;
        if (!target) return;

        const yawT = isHovering ? _mouse.nx * 0.30 : Math.sin(clock.elapsedTime * 0.2) * 0.18;
        const pitchT = isHovering ? -_mouse.ny * 0.14 - 0.04 : Math.cos(clock.elapsedTime * 0.14) * 0.07;

        const yaw = springs.headYaw.update(yawT, dt);
        const pitch = springs.headPitch.update(pitchT, dt);
        _eu.set(pitch, yaw, 0);
        _q.setFromEuler(_eu);
        target.quaternion.slerp(_q, 0.12);
    }

    function applyBreathing(entry, t) {
        if (!entry.bones.spine) return;
        _eu.set(Math.sin(t * 1.35) * 0.011 + Math.sin(t * 2.7) * 0.004, 0, 0);
        _q.setFromEuler(_eu);
        entry.bones.spine.quaternion.slerp(_q, 0.08);
    }

    function applyWeightShift(entry, t, dt) {
        if (!entry.bones.hips) return;
        const shift = Math.sin(t * 0.5) * 0.028;
        const sway = entry.springs.bodySwayZ.update(shift, dt);
        _eu.set(0, 0, sway * 0.6);
        _q.setFromEuler(_eu);
        entry.bones.hips.quaternion.slerp(_q, 0.05);
    }

    // ── Cartoon squash-and-stretch on root ─────────────────
    function applySquashStretch(root, bobY) {
        // At bottom of bob: squash (scale X/Z up, Y down); at top: stretch
        const squashFactor = 1 - bobY * 3.0;
        const stretchFactor = 1 + bobY * 1.5;
        root.scale.x = root.scale.z = squashFactor;
        root.scale.y = stretchFactor;
    }

    // ── Load avatars ───────────────────────────────────────
    function loadOne(idx) {
        if (idx >= AVATARS.length) return;
        const cfg = AVATARS[idx];

        loader.load(cfg.url, gltf => {
            const root = gltf.scene;
            // Blender apply_transforms() baked the Z-up, but the model still needs
            // a 180° flip on X to stand correctly in Three.js Y-up space.
            root.rotation.x = Math.PI;
            root.rotation.y = cfg.rotY;

            // Apply toon material
            applyToonMaterial(root, cfg.color, gradientMap);




            scene.add(root);
            const footY = normaliseHeight(root);
            root.position.set(idx === 0 ? 0 : -20, -footY, 0);

            const mixer = new THREE.AnimationMixer(root);
            const actions = {};
            gltf.animations.forEach(c => { actions[c.name] = mixer.clipAction(c); });

            const entry = { root, mixer, actions, cfg, footY, bones: {}, springs: {}, animState: 'idle' };
            initEntryState(entry);
            // Apply current theme color immediately on load
            updateToonColors(_themeColor);

            if (idx === 0) {
                root.visible = true;
                startGreeting(entry);
            } else {
                root.visible = false;
            }

            loaded[idx] = entry;
            loadOne(idx + 1);
        }, undefined, err => {
            console.warn(`Avatar3D: failed to load "${cfg.name}"`, err);
            loaded[idx] = null;
            loadOne(idx + 1);
        });
    }
    loadOne(0);

    // ── Carousel ───────────────────────────────────────────
    function beginSwitch() {
        if (loaded.filter(Boolean).length < 2) return;
        let nextIdx = (current + 1) % AVATARS.length, tries = 0;
        while (!loaded[nextIdx] && tries++ < AVATARS.length)
            nextIdx = (nextIdx + 1) % AVATARS.length;
        if (!loaded[nextIdx] || nextIdx === current) return;

        const cur = loaded[current];
        const next = loaded[nextIdx];
        if (!cur || !next) return;

        phase = 'walkout';
        slideOut.pos = 0; slideOut.vel = 0;
        slideIn.pos = -9; slideIn.vel = 0;

        playIdx(cur, 1, { speed: 1.6 }); // run clip
        next.root.position.set(-9, -next.footY, 0);
        next.root.visible = true;

        setTimeout(() => { phase = 'walkin'; playIdx(next, 1, { speed: 1.6 }); }, WALKOUT_MS);
        setTimeout(() => {
            phase = 'idle';
            next.root.position.x = 0;
            startGreeting(next);
            if (cur) { cur.root.position.x = -20; cur.root.visible = false; }
            current = nextIdx;
            currentRef.value = nextIdx;
        }, WALKOUT_MS + WALKIN_MS + 200);
    }

    const switchTimer = setInterval(() => {
        if (loaded.filter(Boolean).length >= 2) beginSwitch();
    }, SWITCH_INTERVAL);
    destroyAvatar._cleanup = () => clearInterval(switchTimer);

    window.addEventListener('resize', () => {
        const cw = canvas.offsetWidth, ch = canvas.offsetHeight;
        if (!cw || !ch) return;
        camera.aspect = cw / ch;
        camera.updateProjectionMatrix();
        renderer.setSize(cw, ch);
    });

    // ── Render loop ────────────────────────────────────────
    function animate() {
        animId = requestAnimationFrame(animate);
        const delta = Math.min(clock.getDelta(), 0.05);
        const t = clock.elapsedTime;

        loaded.forEach(e => { if (e) e.mixer.update(delta); });

        // Slide springs
        const cur = loaded[current];
        const nextIdx = (current + 1) % AVATARS.length;
        const next = loaded[nextIdx];

        if (phase === 'walkout' && cur) {
            const f = (9 - slideOut.pos) * 24 - slideOut.vel * 7;
            slideOut.vel += f * delta; slideOut.pos += slideOut.vel * delta;
            cur.root.position.x = slideOut.pos;
        }
        if (phase === 'walkin' && next) {
            const f = (0 - slideIn.pos) * 24 - slideIn.vel * 7;
            slideIn.vel += f * delta; slideIn.pos += slideIn.vel * delta;
            next.root.position.x = slideIn.pos;
        }

        if (phase === 'idle' && cur) {
            const isHovering = _interactionRef && _interactionRef.isHovering;

            // ── Cartoon bouncy bob ──────────────────────────
            const bobSpeed = isHovering ? 1.8 : 1.3;
            const bobAmp = isHovering ? 0.022 : 0.014;  // bigger than cinematic
            const bob = Math.sin(t * bobSpeed) * bobAmp;
            cur.root.position.y = -cur.footY + bob;

            // Squash & stretch (Subway Surfers hallmark)
            applySquashStretch(cur.root, bob);

            // Lean to camera on hover
            const leanTarget = isHovering ? 0.20 : 0.0;
            cur.root.position.z += (leanTarget - cur.root.position.z) * 0.04;

            // Body sway
            const swayZ = Math.sin(t * (isHovering ? 0.78 : 0.52)) * 0.016;
            cur.springs.bodySwayZ.update(swayZ, delta);
            cur.root.rotation.z = cur.springs.bodySwayZ.value;
            cur.root.rotation.y = cur.cfg.rotY + Math.sin(t * 0.4) * 0.010;

            // Head mouse look
            applyHeadLook(cur, delta, isHovering);

            // Greeting / idle / action
            if (cur.animState === 'greeting') {
                if (!cur.greetStart) cur.greetStart = t;
                const elapsed = t - cur.greetStart;
                const alpha = Math.min(elapsed / 0.35, 1);
                if (elapsed < 3.2) {
                    applyCartoonWave(cur, t, alpha);
                    applyBreathing(cur, t);
                    applyWeightShift(cur, t, delta);
                } else {
                    relaxWave(cur, 0.08);
                    if (elapsed > 4.5) startIdle(cur);
                }
            }

            if (cur.animState === 'idle') {
                applyBreathing(cur, t);
                applyWeightShift(cur, t, delta);
                cur.actionTimer -= delta;
                if (cur.actionTimer <= 0) startGreeting(cur);
            }
        }

        renderer.render(scene, camera);
    }
    animate();
}
