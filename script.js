import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// --- APP STATE ---
const state = {
    particleCount: 8000,
    formation: 'sphere',

    // Hands & Gestures
    handDetected: false,
    handPosition: new THREE.Vector3(0, 0, 0), // Primary Hand ID 0
    secondaryHandPosition: new THREE.Vector3(0, 0, 0), // Secondary Hand ID 1
    twoHandsDetected: false,

    // Gesture Logic
    gesture: 'IDLE', // IDLE, FIST, OPEN, PINCH
    gestureTimer: 0, // Debounce
    swipeVelocity: new THREE.Vector3(0, 0, 0),
    handHistory: [], // For swipe detection

    // Physics Config (Slow & Smooth)
    maxSpeed: 0.2,
    maxForce: 0.01,
    separationRadius: 2.0,
    alignRadius: 4.0,
    cohesionRadius: 4.0,
    homeStrength: 0.02,

    // Global Modifiers
    formationScale: 1.0, // Control by 2 hands
    followHand: true,

    // Audio
    audioEnabled: false,
    audioSmoothed: { bass: 0, mid: 0, high: 0 },
    autoRotate: true,
    inputMode: 'mouse'
};

// --- THREE.JS SETUP ---
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x020205, 0.002);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 50;

const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

// --- POST PROCESSING (BLOOM) ---
const renderScene = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85);
bloomPass.threshold = 0;
bloomPass.strength = 1.2;
bloomPass.radius = 0.5;

const composer = new EffectComposer(renderer);
composer.addPass(renderScene);
composer.addPass(bloomPass);

// --- PARTICLE SYSTEMS ---
let particles, geometry, material;
let positionsCurrent, velocities, accelerations, particleStates;
let targetPositions = [], originalTargets = [];

function createTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 32; canvas.height = 32;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
    return new THREE.Texture(canvas);
}

function initParticles(count) {
    if (particles) scene.remove(particles);
    geometry = new THREE.BufferGeometry();

    positionsCurrent = new Float32Array(count * 3);
    velocities = new Float32Array(count * 3);
    accelerations = new Float32Array(count * 3);
    particleStates = new Uint8Array(count);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        positionsCurrent[i3] = (Math.random() - 0.5) * 100;
        positionsCurrent[i3 + 1] = (Math.random() - 0.5) * 100;
        positionsCurrent[i3 + 2] = (Math.random() - 0.5) * 100;
        velocities[i3] = (Math.random() - 0.5) * 0.01;
        velocities[i3 + 1] = (Math.random() - 0.5) * 0.01;
        velocities[i3 + 2] = (Math.random() - 0.5) * 0.01;
        sizes[i] = Math.random();
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positionsCurrent, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const tex = createTexture(); tex.needsUpdate = true;
    material = new THREE.PointsMaterial({
        size: 0.6,
        map: tex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: new THREE.Color(0x00ffff)
    });

    particles = new THREE.Points(geometry, material);
    scene.add(particles);
    calculateTargetPositions();
}

function calculateTargetPositions() {
    const count = state.particleCount;
    targetPositions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        let x, y, z;
        const phi = Math.acos(-1 + (2 * i) / count);
        const theta = Math.sqrt(count * Math.PI) * phi;
        switch (state.formation) {
            case 'sphere': x = 15 * Math.cos(theta) * Math.sin(phi); y = 15 * Math.sin(theta) * Math.sin(phi); z = 15 * Math.cos(phi); break;
            case 'cube': const s = 25; x = (Math.random() - 0.5) * s; y = (Math.random() - 0.5) * s; z = (Math.random() - 0.5) * s; break;
            case 'torus': const R = 12, rT = 5, u = Math.random() * 6.28, v = Math.random() * 6.28;
                x = (R + rT * Math.cos(v)) * Math.cos(u); y = (R + rT * Math.cos(v)) * Math.sin(u); z = rT * Math.sin(v); break;
            case 'spiral': const rad = 10, ratio = i / count, t = ratio * Math.PI * 10;
                x = rad * Math.cos(t); z = rad * Math.sin(t); y = ratio * 50 - 25; break;
            case 'galaxy': const i2 = i + Math.random() * 100, rG = Math.random() * Math.random() * 40, angle = i2 * 0.1, arms = 3, armAngle = (i % arms) * ((Math.PI * 2) / arms), spin = rG * 0.2;
                x = rG * Math.cos(angle + armAngle + spin); y = (Math.random() - 0.5) * (rG * 0.2); z = rG * Math.sin(angle + armAngle + spin); break;
            default: x = (Math.random() - 0.5) * 30; y = (Math.random() - 0.5) * 30; z = (Math.random() - 0.5) * 30;
        }
        targetPositions[i * 3] = x; targetPositions[i * 3 + 1] = y; targetPositions[i * 3 + 2] = z;
    }
}


// --- PHYSICS HELPER: WIND IMPULSE ---
function addWindImpulse(velocity) {
    // Apply a sudden velocity boost to all particles
    const positions = particles.geometry.attributes.position.array;
    const count = state.particleCount;

    // Scale velocity for effect
    const vx = velocity.x * 5.0;
    const vy = velocity.y * 5.0;

    for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        // Add impulse directly to velocities
        velocities[i3] += vx;
        velocities[i3 + 1] += vy;
        // Add random Z scatter
        velocities[i3 + 2] += (Math.random() - 0.5) * 5.0;
    }
}

// --- PHYSICS ENGINE (PHASE 3: GESTURE DRIVEN) ---
function updatePhysics() {
    const count = state.particleCount;
    const positions = particles.geometry.attributes.position.array;

    // 1. Gesture Pre-calcs
    const handVec = new THREE.Vector3().copy(state.handPosition).multiplyScalar(30);

    // Scaling Logic (Two Hands)
    // If two hands, scale formation based on distance
    if (state.twoHandsDetected) {
        // Map distance 0.2->0.8 to Scale 0.5->2.0
        const h1 = state.handPosition;
        const h2 = state.secondaryHandPosition;
        const dist = Math.sqrt((h1.x - h2.x) ** 2 + (h1.y - h2.y) ** 2);
        // Map distance 0.1 (Close) -> 1.0 (Far) to Scale 0.3 -> 2.5
        // Standard "Shoulder width" might be around 0.5 in our coords
        const targetScale = Math.max(0.3, Math.min(2.5, dist * 2.5));
        state.formationScale += (targetScale - state.formationScale) * 0.1;
    } else {
        state.formationScale += (1.0 - state.formationScale) * 0.05; // Return to 1.0
    }

    // Audio Boosts
    const maxSpeedLimit = state.maxSpeed + (state.audioSmoothed.bass * 1.0);
    const forceLimit = state.maxForce + (state.audioSmoothed.mid * 0.05);

    for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const px = positions[i3], py = positions[i3 + 1], pz = positions[i3 + 2];
        const vx = velocities[i3], vy = velocities[i3 + 1], vz = velocities[i3 + 2];

        let fx = 0, fy = 0, fz = 0;

        // A. SEEK TARGET (Modified by Scale & Hand)
        let tx = targetPositions[i3] * state.formationScale;
        let ty = targetPositions[i3 + 1] * state.formationScale;
        let tz = targetPositions[i3 + 2] * state.formationScale;

        // General Audio Expansion
        const expand = 1.0 + (state.audioSmoothed.bass * 0.3);
        tx *= expand; ty *= expand; tz *= expand;

        // If 'Follow Hand' is active, move Center
        if (state.followHand && state.inputMode === 'hand') {
            tx += handVec.x; ty += handVec.y; tz += handVec.z;
        }

        // Steer
        const dx = tx - px, dy = ty - py, dz = tz - pz;

        fx += (dx - vx) * state.homeStrength;
        fy += (dy - vy) * state.homeStrength;
        fz += (dz - vz) * state.homeStrength;

        // B. GESTURE FORCES
        if (state.handDetected) {
            const hx = px - handVec.x;
            const hy = py - handVec.y;
            const hz = pz - handVec.z;
            const hDistSq = hx * hx + hy * hy + hz * hz;

            // 1. PINCH -> Gravity Well (Suck In)
            if (state.gesture === 'PINCH') {
                if (hDistSq < 1600 && hDistSq > 1) { // 40 radius
                    const f = -200.0 / (hDistSq + 10.0); // Negative = Attraction
                    fx += hx * f * 0.05;
                    fy += hy * f * 0.05;
                    fz += hz * f * 0.05;
                }
            }
            // 2. FIST -> Repulsion (Force Field)
            else if (state.gesture === 'FIST') {
                if (hDistSq < 900) { // 30 radius
                    const f = 300.0 / (hDistSq + 1.0); // Positive = Repel
                    fx += hx * f * 0.1;
                    fy += hy * f * 0.1;
                    fz += hz * f * 0.1;
                }
            }
        }

        // Limit Force
        const fMag = Math.sqrt(fx * fx + fy * fy + fz * fz);
        if (fMag > forceLimit) {
            const s = forceLimit / fMag;
            fx *= s; fy *= s; fz *= s;
        }

        accelerations[i3] = fx; accelerations[i3 + 1] = fy; accelerations[i3 + 2] = fz;
    }

    // INTEGRATE
    for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        velocities[i3] += accelerations[i3];
        velocities[i3 + 1] += accelerations[i3 + 1];
        velocities[i3 + 2] += accelerations[i3 + 2];

        const vMag = Math.sqrt(velocities[i3] ** 2 + velocities[i3 + 1] ** 2 + velocities[i3 + 2] ** 2);
        if (vMag > maxSpeedLimit) {
            const s = maxSpeedLimit / vMag;
            velocities[i3] *= s; velocities[i3 + 1] *= s; velocities[i3 + 2] *= s;
        }

        positions[i3] += velocities[i3];
        positions[i3 + 1] += velocities[i3 + 1];
        positions[i3 + 2] += velocities[i3 + 2];
    }
    particles.geometry.attributes.position.needsUpdate = true;
}

// --- GESTURE RECOGNITION SYSTEM ---
function detectGesture(landmarks) {
    // 1. Pinch Detection (Thumb Tip 4 -> Index Tip 8)
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    const pinchDist = Math.sqrt((thumbTip.x - indexTip.x) ** 2 + (thumbTip.y - indexTip.y) ** 2);

    // 2. Fist Detection (Average tip distance to Wrist 0)
    const wrist = landmarks[0];
    const tips = [8, 12, 16, 20]; // Skip thumb for fist avg
    let avgTipDist = 0;
    tips.forEach(i => {
        avgTipDist += Math.sqrt((landmarks[i].x - wrist.x) ** 2 + (landmarks[i].y - wrist.y) ** 2);
    });
    avgTipDist /= 4;

    // Rules
    let newGesture = 'IDLE';
    if (pinchDist < 0.05) newGesture = 'PINCH';
    else if (avgTipDist < 0.15) newGesture = 'FIST'; // Compact
    else if (avgTipDist > 0.25) newGesture = 'OPEN'; // Wide open palm

    // 3. Swipe Detection (Velocity Based)
    // Add current hand center to history
    const currentCenter = new THREE.Vector3(landmarks[9].x, landmarks[9].y, 0);
    state.handHistory.push({ pos: currentCenter, time: Date.now() });
    if (state.handHistory.length > 8) state.handHistory.shift(); // Keep last 8 frames

    if (state.handHistory.length >= 4) {
        const oldest = state.handHistory[0];
        const newest = state.handHistory[state.handHistory.length - 1];
        const dt = (newest.time - oldest.time) / 1000;
        if (dt > 0.05) {
            const dx = (newest.pos.x - oldest.pos.x);
            const dy = (newest.pos.y - oldest.pos.y);
            const speed = Math.sqrt(dx * dx + dy * dy) / dt;

            // If fast speed and not pinching/fisting
            if (speed > 1.5 && newGesture === 'OPEN') {
                // UI feedback
                const statusText = document.getElementById('hand-status-text');
                if (statusText) statusText.innerText = "SWIPE!";

                // TRIGGER PHYSICS EFFECT
                const swipeVec = new THREE.Vector2(dx, dy).normalize();
                addWindImpulse(swipeVec);
            }
        }
    }

    // Debounce / State Update
    if (newGesture !== state.gesture) {
        state.gesture = newGesture;

        // Update UI
        const statusText = document.getElementById('hand-status-text');
        if (statusText) {
            if (newGesture === 'PINCH') statusText.innerText = "Gravity Well (Pinch)";
            else if (newGesture === 'FIST') statusText.innerText = "Repel (Fist)";
            else if (newGesture === 'OPEN') statusText.innerText = "Follow (Open)";
            else statusText.innerText = "Hand Detected";
        }
    }
}

// --- MAIN LOOP & AUDIO ---
// (Audio code same as before, condensed)
let analyser, dataArray;
function initAudio() {
    const listener = new THREE.AudioListener(); camera.add(listener);
    window.addEventListener('click', () => { if (listener.context.state === 'suspended') listener.context.resume(); }, { once: true });
    navigator.mediaDevices.getUserMedia({ audio: true }).then(s => {
        const ctx = listener.context; const src = ctx.createMediaStreamSource(s);
        analyser = ctx.createAnalyser(); analyser.fftSize = 256; src.connect(analyser);
        dataArray = new Uint8Array(analyser.frequencyBinCount); state.audioEnabled = true;
    }).catch(e => console.log(e));
}

const clock = new THREE.Clock();
const mouseVector = new THREE.Vector3();

function animate() {
    requestAnimationFrame(animate);
    const delta = clock.getDelta();
    state.time += delta;

    if (state.audioEnabled && analyser) {
        analyser.getByteFrequencyData(dataArray);
        let b = 0, m = 0; for (let i = 0; i < 5; i++) b += dataArray[i]; for (let i = 6; i < 15; i++) m += dataArray[i];
        state.audioSmoothed.bass += ((b / 5) / 255 - state.audioSmoothed.bass) * 0.2;
        state.audioSmoothed.mid += ((m / 10) / 255 - state.audioSmoothed.mid) * 0.1;
    }

    updatePhysics();

    // Render
    const tension = state.gesture === 'FIST' ? 1.0 : 0.0;
    const sBass = state.audioSmoothed.bass;
    const baseColor = new THREE.Color(0x00ffff);
    const activeColor = new THREE.Color(0xff00ff);
    material.color.lerp(state.gesture !== 'IDLE' ? activeColor : baseColor, 0.1);

    bloomPass.strength = 1.2 + (sBass * 2.0) + (tension * 1.5);
    if (state.autoRotate) particles.rotation.y += 0.001;

    composer.render();
}

// --- MEDIA PIPE HANDLER ---
window.updateHandState = (results) => {
    const statusDot = document.getElementById('hand-status-dot');
    const statusText = document.getElementById('hand-status-text');

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        state.handDetected = true;
        state.inputMode = 'hand';
        if (statusDot) statusDot.classList.add('active');

        // Primary Hand (First detected)
        const lm = results.multiHandLandmarks[0];
        // Map 0..1 to -1..1
        state.handPosition.set(-(lm[9].x - 0.5) * 2, -(lm[9].y - 0.5) * 2, 0);

        // Run Gesture Recognition
        detectGesture(lm);

        // Secondary Hand?
        if (results.multiHandLandmarks.length > 1) {
            state.twoHandsDetected = true;
            const lm2 = results.multiHandLandmarks[1];
            state.secondaryHandPosition.set(-(lm2[9].x - 0.5) * 2, -(lm2[9].y - 0.5) * 2, 0);
        } else {
            state.twoHandsDetected = false;
        }

    } else {
        state.handDetected = false;
        state.twoHandsDetected = false;
        state.inputMode = 'mouse';
        state.gesture = 'IDLE';
        if (statusDot) statusDot.classList.remove('active');
        if (statusText) statusText.innerText = "Mouse Control Active";
    }
};

// --- EVENTS ---
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight); composer.setSize(window.innerWidth, window.innerHeight);
});
window.addEventListener('mousemove', e => {
    if (!state.handDetected) {
        mouseVector.x = (e.clientX / window.innerWidth) * 2 - 1; mouseVector.y = -(e.clientY / window.innerHeight) * 2 + 1;
    }
});
document.getElementById('formation-select').addEventListener('change', e => { state.formation = e.target.value; calculateTargetPositions(); });
document.getElementById('density-select').addEventListener('change', e => { initParticles(parseInt(e.target.value)); });
document.getElementById('follow-hand-toggle').addEventListener('change', e => state.followHand = e.target.checked);
document.getElementById('audio-toggle').addEventListener('change', e => { if (e.target.checked) initAudio(); else state.audioEnabled = false; });

// Start
initParticles(state.particleCount);
animate();

// Loader
setTimeout(() => {
    const l = document.getElementById('loading-overlay');
    if (l) { l.style.opacity = '0'; setTimeout(() => l.style.display = 'none', 1000); }
}, 1000);
