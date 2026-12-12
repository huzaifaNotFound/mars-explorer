import { useEffect, useState } from "react";
import { MeshPhongMaterial, SRGBColorSpace, TextureLoader } from "three";

// The globe's ready event alone doesn't wait for the terrain map. Install
// both maps together so the craters don't pop in after the horizon appears.
export default function useMarsSurface(mounted) {
  const [surface, setSurface] = useState(null);

  useEffect(() => {
    if (!mounted) return;
    let cancelled = false;
    const loader = new TextureLoader();
    const load = (url) => loader.loadAsync(url).catch(() => null);
    const material = new MeshPhongMaterial();

    Promise.all([load("/textures/mars-color.webp"), load("/textures/mars-texture.webp")])
      .then(([map, bumpMap]) => {
        if (cancelled) {
          map?.dispose();
          bumpMap?.dispose();
          return;
        }
        // Keep the globe usable if either texture fails to download.
        if (map) map.colorSpace = SRGBColorSpace;
        else material.color.set("#b65b36");
        material.map = map;
        material.bumpMap = bumpMap;
        setSurface(material);
      });

    return () => {
      cancelled = true;
      material.map?.dispose();
      material.bumpMap?.dispose();
      material.dispose();
    };
  }, [mounted]);

  return surface;
}
