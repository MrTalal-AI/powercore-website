import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const canvas = document.querySelector('[data-container-webgl]');
const stage = canvas?.closest('.hero-art');
const hero = canvas?.closest('.hero');
if (!canvas || !stage || !hero) throw new Error('PowerCore container canvas is missing.');

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
camera.position.set(4.8, 2.8, 5.8);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({
  canvas,
  alpha: true,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

scene.add(new THREE.HemisphereLight(0xd9f6ff, 0x14283c, 2.1));
const keyLight = new THREE.DirectionalLight(0xfff5cf, 3.3);
keyLight.position.set(-3.5, 5, 5);
scene.add(keyLight);
const rimLight = new THREE.PointLight(0x38d1cc, 34, 12, 2);
rimLight.position.set(1.5, 1.3, -2.5);
scene.add(rimLight);

const container = new THREE.Group();
container.scale.setScalar(1.3);
container.position.x = -2.8;
scene.add(container);
const model = new THREE.Group();
container.add(model);

const width = 3.2;
const height = 1.52;
const depth = 1.22;
const shell = new THREE.Mesh(
  new THREE.BoxGeometry(width, height, depth),
  new THREE.MeshStandardMaterial({ color: 0x126274, metalness: 0.48, roughness: 0.4 })
);
model.add(shell);

const ribMaterial = new THREE.MeshStandardMaterial({
  color: 0x43c2bb,
  metalness: 0.58,
  roughness: 0.32
});
const shadowRibMaterial = new THREE.MeshStandardMaterial({
  color: 0x155664,
  metalness: 0.54,
  roughness: 0.38
});
const ribCount = 34;
const ribGeometry = new THREE.BoxGeometry(0.052, height * 0.96, 0.05);
for (let index = 0; index < ribCount; index += 1) {
  const x = -width / 2 + 0.05 + index * ((width - 0.1) / (ribCount - 1));
  for (const side of [-1, 1]) {
    const rib = new THREE.Mesh(ribGeometry, side > 0 ? ribMaterial : shadowRibMaterial);
    rib.position.set(x, 0, side * (depth / 2 + 0.018));
    model.add(rib);
  }
}

const roofRibGeometry = new THREE.BoxGeometry(width * 0.98, 0.035, 0.035);
for (let index = 0; index < 14; index += 1) {
  const rib = new THREE.Mesh(roofRibGeometry, ribMaterial);
  rib.position.set(0, height / 2 + 0.015, -depth / 2 + 0.045 + index * ((depth - 0.09) / 13));
  model.add(rib);
}

const doorMaterial = new THREE.MeshStandardMaterial({ color: 0x145362, metalness: 0.46, roughness: 0.43 });
for (const side of [-1, 1]) {
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.045, height * 0.92, depth * 0.47), doorMaterial);
  door.position.set(width / 2 + 0.018, 0, side * depth * 0.24);
  model.add(door);
  for (let index = 0; index < 7; index += 1) {
    const seam = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, height * 0.87, 0.012),
      shadowRibMaterial
    );
    seam.position.set(width / 2 + 0.045, 0, side * depth * 0.24 - depth * 0.2 + index * depth * 0.066);
    model.add(seam);
  }
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, height * 0.78, 0.035),
    new THREE.MeshStandardMaterial({ color: 0xb9d4ce, metalness: 0.82, roughness: 0.24 })
  );
  bar.position.set(width / 2 + 0.07, 0, side * depth * 0.24);
  model.add(bar);
  for (const y of [-height * 0.31, height * 0.31]) {
    const hinge = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.075, 0.09),
      new THREE.MeshStandardMaterial({ color: 0xd2e0d9, metalness: 0.8, roughness: 0.25 })
    );
    hinge.position.set(width / 2 + 0.064, y, side * depth * 0.24);
    model.add(hinge);
  }
}

const underglow = new THREE.Mesh(
  new THREE.CircleGeometry(1.9, 64),
  new THREE.MeshBasicMaterial({ color: 0x19a8ba, transparent: true, opacity: 0.13, depthWrite: false })
);
underglow.rotation.x = -Math.PI / 2;
underglow.position.y = -height / 2 - 0.45;
model.add(underglow);

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const state = { scroll: 0, pointerX: 0, pointerY: 0, float: 0 };
const baseYaw = -0.28;
const basePitch = 0.1;
let visible = true;
let frame = 0;

const resize = () => {
  const bounds = stage.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.6);
  const widthPx = Math.round(bounds.width * pixelRatio);
  const heightPx = Math.round(bounds.height * pixelRatio);
  if (canvas.width !== widthPx || canvas.height !== heightPx) {
    renderer.setSize(bounds.width, bounds.height, false);
    camera.aspect = bounds.width / bounds.height;
    camera.fov = camera.aspect < 0.9 ? 45 : 34;
    camera.position.set(camera.aspect < 0.9 ? 5.5 : 4.8, 2.8, camera.aspect < 0.9 ? 7.5 : 5.8);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    container.position.x = camera.aspect < 0.9 ? 0 : -2.8;
    container.scale.setScalar(camera.aspect < 0.9 ? 0.94 : 1.3);
  }
};

const render = () => {
  frame = 0;
  if (!visible || document.hidden) return;
  container.rotation.y = baseYaw + state.scroll * Math.PI * 0.38 + state.pointerX * 0.11;
  container.rotation.x = basePitch + state.pointerY * 0.07;
  container.position.y = (camera.aspect < 0.9 ? 0.72 : 0) + (reducedMotion.matches ? 0 : Math.sin(state.float) * 0.045);
  resize();
  renderer.render(scene, camera);
};
const requestRender = () => {
  if (!frame && visible && !document.hidden) frame = window.requestAnimationFrame(render);
};

if (!reducedMotion.matches) {
  gsap.to(state, {
    scroll: 1,
    ease: 'none',
    scrollTrigger: {
      trigger: hero,
      start: 'top top',
      end: 'bottom top',
      scrub: 0.8,
      onUpdate: requestRender
    }
  });
}

if (!reducedMotion.matches) {
  gsap.to(state, {
    float: Math.PI * 2,
    duration: 7,
    repeat: -1,
    ease: 'none',
    onUpdate: requestRender
  });
}

stage.addEventListener('pointermove', (event) => {
  if (reducedMotion.matches) return;
  const bounds = stage.getBoundingClientRect();
  state.pointerX = Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width) * 2 - 1));
  state.pointerY = Math.max(-1, Math.min(1, ((event.clientY - bounds.top) / bounds.height) * 2 - 1));
  requestRender();
}, { passive: true });
stage.addEventListener('pointerleave', () => {
  state.pointerX = 0;
  state.pointerY = 0;
  requestRender();
}, { passive: true });

window.addEventListener('resize', requestRender, { passive: true });
document.addEventListener('visibilitychange', requestRender);
if ('ResizeObserver' in window) new ResizeObserver(requestRender).observe(stage);
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) requestRender();
    else if (frame) {
      window.cancelAnimationFrame(frame);
      frame = 0;
    }
  }, { threshold: 0.01 }).observe(stage);
}

stage.classList.add('webgl-ready');
requestRender();
