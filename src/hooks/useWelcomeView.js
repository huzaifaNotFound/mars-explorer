import { useLayoutEffect, useRef, useState } from "react";
import { MathUtils } from "three";

// Frame the horizon through the explorer's camera. Leaving latitude and
// longitude alone keeps navigation responsive throughout the pullback.
export default function useWelcomeView(globeRef, { width, height }, welcome) {
  const wasOpen = useRef(false);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const globe = globeRef.current;
    if (!ready || !globe || !width || !height) return;

    const camera = globe.camera();
    const ambient = globe.lights().find((light) => light.isAmbientLight);
    const sun = globe.lights().find((light) => light.isDirectionalLight);
    const radius = globe.getGlobeRadius();
    const distance = camera.position.length();
    const focalLength = height / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)));
    const projectedRadius = focalLength * radius / Math.sqrt(distance ** 2 - radius ** 2);
    const horizonRadius = width * 0.87;

    function frame(amount) {
      camera.zoom = MathUtils.lerp(1, horizonRadius / projectedRadius, amount);
      const offset = (horizonRadius + height * 0.10) * amount;
      if (amount) camera.setViewOffset(width, height, 0, -offset, width, height);
      else camera.clearViewOffset();

      if (ambient) ambient.intensity = MathUtils.lerp(0.3, 0.07, amount);
      if (sun) {
        sun.intensity = MathUtils.lerp(2.5, 3.2, amount);
        sun.position.set(1.5, MathUtils.lerp(0.5, 0.85, amount), MathUtils.lerp(1, -0.65, amount));
      }
    }

    const animate = wasOpen.current && !welcome && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    wasOpen.current = welcome;
    if (!animate) {
      frame(welcome ? 1 : 0);
      return;
    }

    const start = performance.now();
    let id;
    function pullBack(now) {
      const progress = MathUtils.clamp((now - start) / 950, 0, 1);
      frame((1 - progress) ** 3);
      if (progress < 1) id = requestAnimationFrame(pullBack);
    }
    id = requestAnimationFrame(pullBack);
    return () => cancelAnimationFrame(id);
  }, [globeRef, height, width, welcome, ready]);

  return () => setReady(true);
}
