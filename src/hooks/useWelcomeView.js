import { useLayoutEffect, useRef, useState } from "react";
import {
  BackSide, MathUtils, Mesh, MeshBasicMaterial, SphereGeometry, SRGBColorSpace, TextureLoader,
} from "three";

const PULLBACK_MS = 1100;

// Prepare the rotating sky while the welcome view is still on screen. Its
// texture must never replace the fixed stars until the camera has pulled back.
function useStarField(globeRef, starsRef, mounted) {
  useLayoutEffect(() => {
    if (!mounted) return;
    const globe = globeRef.current;
    const scene = globe.scene();
    const map = new TextureLoader().load("/starsbg1.jpg", () => {
      sky.visible = true;
    });
    map.colorSpace = SRGBColorSpace;
    const sky = new Mesh(
      new SphereGeometry(globe.getGlobeRadius() * 500),
      new MeshBasicMaterial({ map, side: BackSide, transparent: true, opacity: 0, depthWrite: false }),
    );
    sky.visible = false;
    sky.renderOrder = -1;
    scene.add(sky);
    starsRef.current = sky;

    return () => {
      scene.remove(sky);
      sky.geometry.dispose();
      sky.material.dispose();
      map.dispose();
      starsRef.current = null;
    };
  }, [globeRef, starsRef, mounted]);
}

export default function useWelcomeView({
  globeRef, globeContainerRef, glowMaterialRef, dimensions: { width, height }, welcome,
}) {
  const [ready, setReady] = useState(false);
  const starsRef = useRef(null);
  useStarField(globeRef, starsRef, width > 0 && height > 0);
  // A remount after resizing below the desktop breakpoint skips the entrance.
  const entry = useRef(welcome ? { start: null } : null);

  useLayoutEffect(() => {
    const globe = globeRef.current;
    const container = globeContainerRef.current;
    if (!globe || !container || !width || !height) return;
    if (!ready) {
      container.style.setProperty("--map-opacity", "0");
      container.toggleAttribute("data-map-hidden", true);
      return;
    }

    const camera = globe.camera();
    const ambient = globe.lights().find((light) => light.isAmbientLight);
    const sun = globe.lights().find((light) => light.isDirectionalLight);
    const radius = globe.getGlobeRadius();
    const distance = camera.position.length();
    const focalLength = height / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)));
    const projectedRadius = focalLength * radius / Math.sqrt(distance ** 2 - radius ** 2);
    const horizonRadius = width * 0.87;

    function frame(progress) {
      // Zero velocity at both ends, with a longer deceleration into orbit.
      const amount = (1 - progress) ** 3 * (1 + 3 * progress);
      camera.zoom = MathUtils.lerp(1, horizonRadius / projectedRadius, amount);
      const offset = (horizonRadius + height * 0.10) * amount;
      if (amount) camera.setViewOffset(width, height, 0, -offset, width, height);
      else camera.clearViewOffset();

      if (ambient) ambient.intensity = MathUtils.lerp(0.3, 0.07, amount);
      if (sun) {
        sun.intensity = MathUtils.lerp(2.5, 3.2, amount);
        sun.position.set(1.5, MathUtils.lerp(0.5, 0.85, amount), MathUtils.lerp(1, -0.65, amount));
      }

      const opacity = MathUtils.smoothstep(progress, 0.56, 0.92);
      container.style.setProperty("--map-opacity", String(opacity));
      container.toggleAttribute("data-map-hidden", opacity === 0);
      glowMaterialRef.current.opacity = opacity;
      starsRef.current.material.opacity = MathUtils.smoothstep(progress, 0.78, 1);
    }

    if (welcome) {
      frame(0);
      return;
    }

    if (!entry.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      entry.current = null;
      frame(1);
      return;
    }

    // Reuse the start time if the viewport changes during the transition.
    const start = entry.current.start ??= performance.now();
    let id;
    function pullBack(now) {
      const progress = MathUtils.clamp((now - start) / PULLBACK_MS, 0, 1);
      frame(progress);
      if (progress < 1) id = requestAnimationFrame(pullBack);
      else entry.current = null;
    }
    pullBack(performance.now());
    return () => cancelAnimationFrame(id);
  }, [globeRef, globeContainerRef, glowMaterialRef, starsRef, height, width, welcome, ready]);

  return () => setReady(true);
}
