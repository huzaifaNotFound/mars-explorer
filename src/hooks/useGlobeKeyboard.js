import { useCallback, useEffect, useRef, useState } from "react";
import { rotateGlobe } from "./useGlobeDrag";
import usePressedKeys from "./usePressedKeys";

const SPEED = 0.45;
const DISCRETE = new Set(["r", "h", "l", "a", "d", "e", "Escape", "Enter"]);
const ACTION_COOLDOWN_MS = 340;

export default function useGlobeKeyboard({
  globeRef,
  globeContainerRef,
  resetButtonRef,
  creditButtonRef,
  mode,
  setMode,
  focusedIndex,
  setFocusedIndex,
  selectedMission,
  setSelectedMission,
  marsPointsBase,
  panelApiRef,
  enabled = true,
}) {
  const pressedKeys = usePressedKeys();
  const [focusZone, setFocusZone] = useState("view");

  const keysPressed = useRef(new Set());
  const rafId = useRef(null);
  const lastActionAt = useRef(0);

  const zoneRef = useRef("view");
  const previousZoneRef = useRef("view");
  const panelOriginRef = useRef("navigate");

  const modeRef = useRef(mode);
  const focusedIndexRef = useRef(focusedIndex);
  const marsPointsBaseRef = useRef(marsPointsBase);
  const selectedMissionRef = useRef(selectedMission);

  useEffect(() => {
    modeRef.current = mode;
    focusedIndexRef.current = focusedIndex;
    marsPointsBaseRef.current = marsPointsBase;
    selectedMissionRef.current = selectedMission;
  }, [mode, focusedIndex, marsPointsBase, selectedMission]);

  const setZone = useCallback((z) => {
    zoneRef.current = z;
    setFocusZone(z);
  }, []);

  const applyMode = useCallback(
    (m) => {
      modeRef.current = m;
      setMode(m);
    },
    [setMode]
  );

  const focusGlobe = useCallback(
    () => globeContainerRef.current?.focus(),
    [globeContainerRef]
  );

  const openMission = useCallback(
    (target) => {
      const points = marsPointsBaseRef.current;

      const index =
        typeof target === "number"
          ? target
          : points.findIndex((p) => p.name === target?.name);

      const point = points[index];

      if (!point) return;

      if (modeRef.current !== "panel") {
        panelOriginRef.current = modeRef.current;
      }

      focusedIndexRef.current = index;
      setFocusedIndex(index);

      selectedMissionRef.current = point;
      setSelectedMission(point);

      applyMode("panel");
      setZone("view");
      focusGlobe();
    },
    [
      applyMode,
      focusGlobe,
      setFocusedIndex,
      setSelectedMission,
      setZone,
    ]
  );

  const closePanel = useCallback(() => {
    selectedMissionRef.current = null;
    setSelectedMission(null);

    if (panelOriginRef.current === "globe") {
      globeRef.current?.pointOfView({ altitude: 2.5 }, 500);
    }
    applyMode(panelOriginRef.current);
    setZone("view");
    focusGlobe();
  }, [applyMode, focusGlobe, globeRef, setSelectedMission, setZone]);

  const exitToGlobe = useCallback(() => {
    selectedMissionRef.current = null;
    setSelectedMission(null);

    applyMode("globe");
    setZone("view");
    focusGlobe();
  }, [applyMode, focusGlobe, setSelectedMission, setZone]);

  const stashZone = useCallback(() => {
    const zone = zoneRef.current;
    if (zone !== "reset" && zone !== "credit") {
      previousZoneRef.current = zone;
    }
  }, []);

  const toggleReset = useCallback(() => {
    if (zoneRef.current === "reset") {
      setZone(previousZoneRef.current);
      focusGlobe();
    } else {
      stashZone();
      resetButtonRef.current?.focus();
    }
  }, [focusGlobe, resetButtonRef, setZone, stashZone]);

  const toggleCredit = useCallback(() => {
    if (zoneRef.current === "credit") {
      setZone(previousZoneRef.current);
      focusGlobe();
    } else {
      stashZone();
      creditButtonRef.current?.focus();
    }
  }, [creditButtonRef, focusGlobe, setZone, stashZone]);

  const toggleLink = useCallback(() => {
    if (modeRef.current !== "panel") return;
    if (!selectedMissionRef.current?.mission?.external_link) return;

    setZone(zoneRef.current === "link" ? "view" : "link");
  }, [setZone]);

  const toggleZoom = useCallback(() => {
    if (modeRef.current !== "panel") return;

    focusGlobe();
    if (zoneRef.current === "zoom") {
      setZone("view");
      return;
    }

    if (!panelApiRef?.current?.photoCount) return;

    setZone("zoom");
  }, [focusGlobe, panelApiRef, setZone]);

  useEffect(() => {
    const btn = resetButtonRef?.current;

    if (!btn) return;

    const onFocus = () => {
      if (zoneRef.current === "reset") return;
      if (zoneRef.current !== "credit") {
        previousZoneRef.current = zoneRef.current;
      }
      setZone("reset");
    };

    const onBlur = () => {
      if (zoneRef.current === "reset") {
        setZone(previousZoneRef.current);
      }
    };

    btn.addEventListener("focus", onFocus);
    btn.addEventListener("blur", onBlur);

    return () => {
      btn.removeEventListener("focus", onFocus);
      btn.removeEventListener("blur", onBlur);
    };
  }, [resetButtonRef, setZone]);

  useEffect(() => {
    const btn = creditButtonRef?.current;

    if (!btn) return;

    const onFocus = () => {
      if (zoneRef.current === "credit") return;
      if (zoneRef.current !== "reset") {
        previousZoneRef.current = zoneRef.current;
      }
      setZone("credit");
    };

    const onBlur = () => {
      if (zoneRef.current === "credit") {
        setZone(previousZoneRef.current);
      }
    };

    btn.addEventListener("focus", onFocus);
    btn.addEventListener("blur", onBlur);

    return () => {
      btn.removeEventListener("focus", onFocus);
      btn.removeEventListener("blur", onBlur);
    };
  }, [creditButtonRef, setZone]);

  const stepMission = useCallback((dir) => {
    const points = marsPointsBaseRef.current;

    if (!points.length) return;

    const next =
      (focusedIndexRef.current + dir + points.length) %
      points.length;

    focusedIndexRef.current = next;
    setFocusedIndex(next);

    if (modeRef.current === "panel") {
      selectedMissionRef.current = points[next];
      setSelectedMission(points[next]);
    }
  }, [setFocusedIndex, setSelectedMission]);

  const toggleNavigation = useCallback(() => {
    const mode = modeRef.current;
    const pov = globeRef.current?.pointOfView();

    if (mode === "navigate") {
      if (pov) {
        globeRef.current.pointOfView(
          {
            lat: pov.lat,
            lng: pov.lng,
            altitude: 2.5,
          },
          800
        );
      }

      applyMode("globe");
      focusGlobe();

      return;
    }

    const points = marsPointsBaseRef.current;

    if (pov && points.length > 0) {
      let minIndex = 0;
      let minDistance = Infinity;

      points.forEach((point, index) => {
        const x =
          (((point.lng - pov.lng + 540) % 360) - 180) *
          Math.cos(
            ((pov.lat + point.lat) / 2) *
              (Math.PI / 180)
          );

        const y = point.lat - pov.lat;

        const distanceSq = x * x + y * y;

        if (distanceSq < minDistance) {
          minDistance = distanceSq;
          minIndex = index;
        }
      });

      focusedIndexRef.current = minIndex;
      setFocusedIndex(minIndex);
    }

    applyMode("navigate");
    focusGlobe();
  }, [applyMode, focusGlobe, globeRef, setFocusedIndex]);

  const changePhoto = useCallback((dir) => {
    focusGlobe();
    if (zoneRef.current !== "zoom") setZone("view");
    if (dir < 0) panelApiRef.current?.prevPhoto();
    else panelApiRef.current?.nextPhoto();
  }, [focusGlobe, panelApiRef, setZone]);

  // Key presses and the matching controls in the bottom bar share actions.
  const activateControl = useCallback((key) => {
    const mode = modeRef.current;
    const zone = zoneRef.current;
    const direction = key === "ArrowLeft" ? -1 : key === "ArrowRight" ? 1 : 0;

    if (key === "r" && zone !== "zoom") return toggleReset();
    if (key === "h" && zone !== "zoom") return toggleCredit();

    if (zone === "reset" || zone === "credit") {
      const reset = zone === "reset";
      if (key === "Escape") return reset ? toggleReset() : toggleCredit();
      if (key === "Enter") (reset ? resetButtonRef : creditButtonRef).current?.click();
      return;
    }

    if (key === "Escape") {
      if (zone === "zoom") return toggleZoom();
      if (mode === "panel") return closePanel();
      return toggleNavigation();
    }

    if (mode === "panel") {
      if (key === "e") return toggleZoom();
      if (zone === "zoom") {
        if (direction) changePhoto(direction);
        return;
      }

      if (key === "l") return toggleLink();
      if (zone === "link") {
        if (key === "Enter") {
          toggleLink();
          const url = selectedMissionRef.current?.mission?.external_link;
          if (url) window.open(url, "_blank", "noopener,noreferrer");
        }
        return;
      }

      if (key === "a" || key === "d") return changePhoto(key === "a" ? -1 : 1);
      if (direction) stepMission(direction);
    } else if (mode === "navigate") {
      if (direction) stepMission(direction);
      if (key === "Enter") openMission(focusedIndexRef.current);
    } else if (globeRef.current && key.startsWith("Arrow")) {
      const vertical = key === "ArrowUp" ? 1 : key === "ArrowDown" ? -1 : 0;
      rotateGlobe(globeRef.current, vertical * 6, direction * 6);
    }
  }, [
    changePhoto, closePanel, creditButtonRef, globeRef, openMission, resetButtonRef,
    stepMission, toggleCredit, toggleLink, toggleNavigation, toggleReset, toggleZoom,
  ]);

  useEffect(() => {
    const held = keysPressed.current;
    const tick = () => {
      if (
        !enabled ||
        !globeRef.current ||
        held.size === 0 ||
        modeRef.current !== "globe" ||
        zoneRef.current !== "view"
      ) {
        rafId.current = null;
        return;
      }

      const pov = globeRef.current.pointOfView();

      let { lat, lng } = pov;

      if (held.has("ArrowUp")) {
        lat = Math.min(lat + SPEED, 90);
      }

      if (held.has("ArrowDown")) {
        lat = Math.max(lat - SPEED, -90);
      }

      if (held.has("ArrowLeft")) {
        lng -= SPEED;
      }

      if (held.has("ArrowRight")) {
        lng += SPEED;
      }

      globeRef.current.pointOfView({ lat, lng }, 0);

      rafId.current = requestAnimationFrame(tick);
    };

    const onKeyDown = (e) => {
      // Do absolutely nothing while the welcome screen is open.
      if (!enabled) return;

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const tag = document.activeElement?.tagName;

      if (tag === "INPUT" || tag === "TEXTAREA") return;

      const key =
        e.key.length === 1
          ? e.key.toLowerCase()
          : e.key;

      const isArrow = key.startsWith("Arrow");

      const mode = modeRef.current;

      const discrete =
        DISCRETE.has(key) ||
        (mode !== "globe" &&
          (key === "ArrowLeft" || key === "ArrowRight"));

      if (discrete && e.repeat) {
        e.preventDefault();
        return;
      }

      if (discrete) {
        const now = performance.now();

        if (
          now - lastActionAt.current <
          ACTION_COOLDOWN_MS
        ) {
          e.preventDefault();
          return;
        }

        lastActionAt.current = now;
      }

      if (!discrete && !isArrow) return;
      e.preventDefault();
      if (mode === "globe" && zoneRef.current === "view" && isArrow) {
        held.add(key);
        if (!rafId.current) rafId.current = requestAnimationFrame(tick);
        return;
      }

      activateControl(key);
    };

    const onKeyUp = (e) => {
      held.delete(e.key);
    };

    const onBlur = () => {
      held.clear();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);

      if (rafId.current) {
        cancelAnimationFrame(rafId.current);
        rafId.current = null;
      }

      held.clear();
    };
  }, [activateControl, enabled, globeRef]);

  return {
    pressedKeys,
    focusZone,
    openMission,
    closePanel,
    exitToGlobe,
    toggleZoom,
    changePhoto,
    activateControl,
  };
}
