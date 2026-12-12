import { useEffect, useRef } from "react";

const DRAG_THRESHOLD = 5;
const MAX_DEGREES_PER_SECOND = 120;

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
}

export default function useGlobeDrag(globeRef, enabled) {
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
    rotateGlobe(globeRef.current, dy * scale, -dx * scale);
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
    }
    drag.nextX = event.clientX;
    drag.nextY = event.clientY;
    if (drag.frame === null) drag.frame = requestAnimationFrame(() => rotate(drag));
  }

  function finish(event) {
    const drag = current.current;
    if (!drag || drag.id !== event.pointerId) return;
    current.current = null;
    endDrag(drag);
    if (event.type === "pointerup" && drag.frame !== null) rotate(drag);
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
