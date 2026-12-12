import { useEffect, useRef } from "react";

const DRAG_THRESHOLD = 5;
const MAX_DEGREES_PER_SECOND = 120;
const NAVIGATION_EXIT_COSINE = Math.cos(65 * Math.PI / 180);

export function rotateGlobe(globe, deltaLat, deltaLng) {
  const { lat, lng } = globe.pointOfView();
  globe.pointOfView({
    lat: Math.max(-89.99, Math.min(89.99, lat + deltaLat)),
    lng: ((lng + deltaLng + 540) % 360) - 180,
  });
}

function endDrag(drag) {
  if (!drag) return;
  cancelAnimationFrame(drag.frame);
  drag.surface.classList.remove("globe-dragging");
  if (drag.target.hasPointerCapture(drag.id)) {
    drag.target.releasePointerCapture(drag.id);
  }
  // A pointOfView rotation cancels any running zoom. Wait until the final
  // pointer movement so further dragging cannot strand the camera zoomed in.
  drag.zoomOut?.();
}

export default function useGlobeDrag({ globeRef, enabled, navigationTarget, exitToGlobe }) {
  const current = useRef(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    const cancel = () => {
      endDrag(current.current);
      current.current = null;
    };
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("blur", cancel);
      cancel();
    };
  }, [enabled]);

  function onPointerDown(event) {
    if (!enabled || event.button !== 0 || !event.isPrimary || current.current) return;
    const surface = event.currentTarget;
    const target = event.target.closest(".mission-marker") ?? surface;
    target.setPointerCapture(event.pointerId);
    suppressClick.current = false;
    current.current = {
      surface, target, id: event.pointerId,
      x: event.clientX, y: event.clientY,
      time: performance.now(), frame: null,
    };
  }

  function rotate(drag) {
    drag.frame = null;
    const now = performance.now();
    const dx = drag.nextX - drag.x;
    const dy = drag.nextY - drag.y;
    const distance = Math.hypot(dx, dy);
    if (!globeRef.current || !distance) return;

    // Consume one frame's movement and discard any excess. A fast flick or
    // a stalled frame must never queue up a spin after the pointer stops.
    const limit = MAX_DEGREES_PER_SECOND * Math.min(now - drag.time, 50) / 1000;
    const scale = Math.min(160 / drag.surface.clientHeight, limit / distance);
    const globe = globeRef.current;
    rotateGlobe(globe, dy * scale, -dx * scale);
    if (navigationTarget && !drag.zoomOut) {
      // Normalize both directions so the angular cutoff is independent of zoom.
      const site = globe.getCoords(navigationTarget.lat, navigationTarget.lng);
      const camera = globe.camera().position;
      const cosAngle = camera.dot(site) / (camera.length() * globe.getGlobeRadius());
      // Allow for floating-point rounding at exactly 65°.
      if (cosAngle < NAVIGATION_EXIT_COSINE - 1e-12) {
        exitToGlobe();
        drag.zoomOut = () => globe.pointOfView({ altitude: 2.5 }, 800);
      }
    }
    drag.x = drag.nextX;
    drag.y = drag.nextY;
    drag.time = now;
  }

  function onPointerMove(event) {
    const drag = current.current;
    if (!drag || drag.id !== event.pointerId) return;
    if (!suppressClick.current) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < DRAG_THRESHOLD) return;
      suppressClick.current = true;
      drag.surface.classList.add("globe-dragging");
      // The marker can disappear during a drag when navigation ends.
      if (drag.target !== drag.surface) {
        drag.target = drag.surface;
        drag.target.setPointerCapture(drag.id);
      }
    }
    drag.nextX = event.clientX;
    drag.nextY = event.clientY;
    if (drag.frame === null) drag.frame = requestAnimationFrame(() => rotate(drag));
  }

  function finish(event) {
    const drag = current.current;
    if (!drag || drag.id !== event.pointerId) return;
    if (event.type === "lostpointercapture" && event.target !== drag.target) return;
    current.current = null;
    if (event.type === "pointerup" && drag.frame !== null) {
      cancelAnimationFrame(drag.frame);
      rotate(drag);
    }
    endDrag(drag);
  }

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: finish,
    onPointerCancel: finish,
    onLostPointerCapture: finish,
    onClickCapture(event) {
      if (suppressClick.current && event.detail) event.stopPropagation();
    },
  };
}
