import { useRef, useEffect, useMemo, useCallback, useState } from "react";
import Globe from "react-globe.gl";
import * as THREE from "three";
import surfaceMissions from "../assets/surfacemissions.json";
import ResetBtn from "./ResetBtn";
import MissionPanel from "./missionPanel";
import ModeIndicator from "./ModeIndicator";
import useGlobeKeyboard from "../hooks/useGlobeKeyboard";
import useWelcomeView from "../hooks/useWelcomeView";
import useGlobeDrag from "../hooks/useGlobeDrag";

// Put the northern label above its dot for closely spaced landing sites.
const LABEL_ABOVE = new Set(["viking-1", "insight", "opportunity", "perseverance"]);

function makeMissionMarker(point) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "mission-marker";
  if (LABEL_ABOVE.has(point.mission.id)) button.classList.add("label-above");
  button.dataset.index = point.index;
  if (point.isFocused) button.setAttribute("aria-current", "true");
  const label = document.createElement("span");
  label.textContent = point.mission.name;
  button.appendChild(label);
  return button;
}

function createGlowTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0.0, "rgba(255,255,255,65)");
  gradient.addColorStop(0.3, "rgba(255,255,255,0.8)");
  gradient.addColorStop(1.0, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}
const GLOW_SCALE = 0.05;
const MARKER_ALTITUDE = 0.02;
export default function MarsGlobe({ keyboardEnabled = true }) {
  const globeRef = useRef();
  const glowTextureRef = useRef();
  const resetButtonRef = useRef();
  const creditButtonRef = useRef();
  const globeContainerRef = useRef();
  const panelApiRef = useRef(null);
  const [mode, setMode] = useState("globe");
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [selectedMission, setSelectedMission] = useState(null);
  const [photoCount, setPhotoCount] = useState(0);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  useEffect(() => {
    if (keyboardEnabled) globeContainerRef.current?.focus();
  }, [keyboardEnabled]);
  useEffect(() => {
    const container = globeContainerRef.current;
    if (!container) return;

    const updateSize = () => {
      setDimensions({
        width: container.clientWidth,
        height: container.clientHeight,
      });
    };

    updateSize();

    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    glowTextureRef.current = createGlowTexture();
    return () => glowTextureRef.current?.dispose();
  }, []);
  const onGlobeReady = useWelcomeView(globeRef, dimensions, !keyboardEnabled);

  const marsPointsBase = useMemo(() => {
    return surfaceMissions.flatMap((mission) =>
      mission.surface_locations.map((location) => ({
        lat: location.lat,
        lng: location.lon,
        name: location.name,
        mission,
      })),
    );
  }, []);
  const marsPoints = useMemo(() => {
    if (!keyboardEnabled) return [];
    return marsPointsBase.map((point, index) => ({
      ...point,
      index,
      isFocused: (mode === "navigate" || mode === "panel") && index === focusedIndex,
    }));
  }, [marsPointsBase, mode, focusedIndex, keyboardEnabled]);
  useEffect(() => {
    if ((mode === "navigate" || mode === "panel") && globeRef.current && marsPointsBase.length > 0) {
      const point = marsPointsBase[focusedIndex];
      if (!point) return;
      globeRef.current.pointOfView({ lat: point.lat, lng: point.lng, altitude: 1.5 }, 500);
    }
  }, [focusedIndex, mode, marsPointsBase]);
  const makeGlowObject = useCallback(() => {
    const radius = globeRef.current?.getGlobeRadius?.() ?? 100;
    const size = radius * GLOW_SCALE;
    const material = new THREE.SpriteMaterial({
      map: glowTextureRef.current,
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      depthTest: true,
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(size, size, 1);
    return sprite;
  }, []);
  const {
    pressedKeys, focusZone, exitToGlobe, openMission, closePanel,
    activateControl, toggleZoom, changePhoto,
  } = useGlobeKeyboard({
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
    enabled: keyboardEnabled,
  });
  const dragHandlers = useGlobeDrag(globeRef, keyboardEnabled && focusZone !== "zoom");

  return (
    <div
      className="relative h-full w-full outline-none"
      tabIndex={-1}
      ref={globeContainerRef}
      onMouseDown={(event) => {
        // Keep keyboard focus and its corresponding controls stable during a click.
        if (event.button === 0 && event.target.closest("button, a")) event.preventDefault();
      }}
    >
      {/* Keep native orbit/zoom gestures off the canvas. The wrapper owns
          rotation so that dragging a label also respects the speed limit. */}
      <div
        className={`isolate h-full w-full cursor-grab touch-none select-none [&_canvas]:pointer-events-none ${
          keyboardEnabled ? "" : "welcome-sky"
        }`}
        {...dragHandlers}
        onClick={(event) => {
          const marker = event.target.closest(".mission-marker");
          if (marker) openMission(Number(marker.dataset.index));
        }}
      >
        {dimensions.width > 0 && dimensions.height > 0 && (
          <Globe
            width={dimensions.width}
            height={dimensions.height}
            ref={globeRef}
            onGlobeReady={onGlobeReady}
            globeImageUrl="/textures/mars-color.webp"
            bumpImageUrl="/textures/mars-texture.webp"
            backgroundColor={keyboardEnabled ? "#05070a" : "rgba(0,0,0,0)"}
            backgroundImageUrl={keyboardEnabled ? "/starsbg1.jpg" : null}
            animateIn={false}
            enablePointerInteraction={false}
            showAtmosphere={true}
            atmosphereColor={keyboardEnabled ? "#cb7b52" : "#ffa469"}
            atmosphereAltitude={keyboardEnabled ? 0.12 : 0.08}
            objectsData={marsPoints}
            objectLat="lat"
            objectLng="lng"
            objectAltitude={MARKER_ALTITUDE}
            objectFacesSurface={false}
            objectThreeObject={makeGlowObject}
            htmlElementsData={marsPoints}
            htmlLat="lat"
            htmlLng="lng"
            htmlAltitude={MARKER_ALTITUDE}
            htmlElement={makeMissionMarker}
          />
        )}
      </div>
      <div hidden={!keyboardEnabled}>
        <ResetBtn
          globeRef={globeRef}
          resetButtonRef={resetButtonRef}
          creditButtonRef={creditButtonRef}
          globeContainerRef={globeContainerRef}
          onReset={exitToGlobe}
          pressedKeys={pressedKeys}
        />
        <MissionPanel
          mission={selectedMission}
          focusZone={focusZone}
          pressedKeys={pressedKeys}
          apiRef={panelApiRef}
          onPhotoCountChange={setPhotoCount}
          onClose={closePanel}
          onToggleZoom={toggleZoom}
          onChangePhoto={changePhoto}
        />
        <ModeIndicator
          mode={mode}
          focusZone={focusZone}
          pressedKeys={pressedKeys}
          hasLink={!!selectedMission?.mission?.external_link}
          photoCount={photoCount}
          onAction={activateControl}
        />
      </div>
    </div>
  );
}
