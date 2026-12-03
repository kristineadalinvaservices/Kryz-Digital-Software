import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * Abstract sculpture: a chrome knot inside a glass shell, layered translucent slabs,
 * and thin electric blue rings. Rotates slowly and leans toward the cursor.
 * Returns a dispose function that frees every GPU resource.
 */
export function mountSculpture(container: HTMLElement, opts: { onReady: () => void; onSlow?: () => void }): () => void {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.2, 9.6);

  const root = new THREE.Group();
  scene.add(root);
  const disposables: { dispose: () => void }[] = [envTex, pmrem];
  const add = <G extends THREE.BufferGeometry, M extends THREE.Material>(g: G, m: M) => {
    disposables.push(g, m);
    const mesh = new THREE.Mesh(g, m);
    root.add(mesh);
    return mesh;
  };

  // Core: polished chrome knot
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xd6dbe4, metalness: 1, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 });
  const knot = add(new THREE.TorusKnotGeometry(0.82, 0.24, 260, 40, 2, 3), chrome);

  // Glass shell
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xb9cbff, metalness: 0, roughness: 0.06, transmission: 1, thickness: 1.4, ior: 1.38,
    transparent: true, opacity: 0.32, clearcoat: 1, iridescence: 0.5, side: THREE.DoubleSide,
  });
  add(new THREE.IcosahedronGeometry(1.75, 6), glass);

  // Layered translucent slabs
  const slabGeo = new THREE.BoxGeometry(2.9, 1.7, 0.05, 1, 1, 1);
  disposables.push(slabGeo);
  const slabs: THREE.Mesh[] = [];
  [0x2f66f5, 0x8fb0ff, 0xf2f0ea].forEach((c, i) => {
    const m = new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.1, roughness: 0.25, transmission: 0.9, thickness: 0.3, transparent: true, opacity: 0.42 - i * 0.08 });
    disposables.push(m);
    const s = new THREE.Mesh(slabGeo, m);
    s.position.set(0.35 * (i - 1), -0.15 * (i - 1), -0.9 + i * 0.9);
    s.rotation.set(0.35 - i * 0.2, -0.5 + i * 0.45, 0.25 * (i - 1));
    root.add(s);
    slabs.push(s);
  });

  // Electric blue rings
  const ringMat = new THREE.MeshPhysicalMaterial({ color: 0x2f66f5, metalness: 0.9, roughness: 0.2, emissive: 0x1d3fbf, emissiveIntensity: 0.6 });
  const ring1 = add(new THREE.TorusGeometry(2.25, 0.022, 16, 240), ringMat);
  ring1.rotation.set(1.2, 0.2, 0);
  const ring2 = add(new THREE.TorusGeometry(2.5, 0.012, 12, 240), new THREE.MeshPhysicalMaterial({ color: 0xf2f0ea, metalness: 1, roughness: 0.3 }));
  ring2.rotation.set(-0.4, 0.9, 0.3);

  // Small chrome satellites
  const satGeo = new THREE.SphereGeometry(0.12, 32, 32);
  disposables.push(satGeo);
  const sats = [0, 1, 2].map((i) => {
    const s = new THREE.Mesh(satGeo, chrome);
    root.add(s);
    return { mesh: s, r: 2.25 + i * 0.12, speed: 0.18 + i * 0.07, phase: i * 2.1 };
  });

  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(3, 4, 5);
  const rim = new THREE.PointLight(0x2f66f5, 30, 20);
  rim.position.set(-3, -1, 2);
  scene.add(key, rim, new THREE.AmbientLight(0x8899cc, 0.25));

  // Size
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // Cursor response (desktop pointer only)
  const target = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    target.x = (e.clientX / window.innerWidth) * 2 - 1;
    target.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  // Only animate when visible
  let visible = true;
  const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
  io.observe(container);

  const clock = new THREE.Clock();
  let raf = 0;
  let first = true;
  // Performance guard: if early frames are slow (software rendering, weak GPU), hand back to the static artwork.
  const frameTimes: number[] = [];
  let last = 0;
  const tick = () => {
    raf = requestAnimationFrame(tick);
    if (!visible || document.hidden) { last = 0; return; }
    const now = performance.now();
    if (last && frameTimes.length < 40) {
      frameTimes.push(now - last);
      if (frameTimes.length === 40) {
        const median = [...frameTimes].sort((a, b) => a - b)[20];
        if (median > 45) { opts.onSlow?.(); return; }
      }
    }
    last = now;
    const t = clock.getElapsedTime();
    root.rotation.y = t * 0.12;
    root.rotation.x += (target.y * 0.22 - root.rotation.x) * 0.04;
    root.rotation.z += (-target.x * 0.12 - root.rotation.z) * 0.04;
    knot.rotation.x = t * 0.1;
    knot.rotation.z = t * 0.06;
    ring1.rotation.z = t * 0.08;
    slabs.forEach((s, i) => (s.position.y = -0.15 * (i - 1) + Math.sin(t * 0.5 + i) * 0.06));
    sats.forEach(({ mesh, r, speed, phase }) => {
      const a = t * speed + phase;
      mesh.position.set(Math.cos(a) * r, Math.sin(a * 1.3) * 0.6, Math.sin(a) * r * 0.5);
    });
    renderer.render(scene, camera);
    if (first) {
      first = false;
      opts.onReady();
    }
  };
  tick();

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", onMove);
    ro.disconnect();
    io.disconnect();
    disposables.forEach((d) => d.dispose());
    renderer.dispose();
    renderer.domElement.remove();
  };
}
