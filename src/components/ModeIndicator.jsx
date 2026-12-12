import { Arrow, Keycap } from "./ui";

const ARROW_KEY = {
  up: "ArrowUp",
  left: "ArrowLeft",
  down: "ArrowDown",
  right: "ArrowRight",
};

const CSS = `
@keyframes modeIndicatorFadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}
`;

function Hint({ label, onClick, children }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      className={`flex items-center space-x-1 whitespace-nowrap text-text-muted ${
        onClick ? "hover:text-text-primary hover:brightness-125 active:scale-95" : ""
      }`}
    >
      {children}
      <span className="ml-2">{label}</span>
    </Tag>
  );
}

export default function ModeIndicator({ mode, focusZone = "view", pressedKeys, hasLink = false, photoCount = 0, onAction }) {
  const down = (k) => !!pressedKeys?.has(k);
  const context = focusZone === "view" ? mode : focusZone;

  const arrow = (dir) => {
    const label = context === "globe"
      ? `Rotate ${dir}`
      : `${dir === "left" ? "Previous" : "Next"} ${context === "zoom" ? "photo" : "mission"}`;
    const key = ARROW_KEY[dir];

    return (
      <button aria-label={label} onClick={() => onAction(key)} className="flex hover:brightness-150 active:scale-90">
        <Keycap icon tone="secondary" pressed={down(key)}>
          <Arrow dir={dir} className="w-5 h-5" />
        </Keycap>
      </button>
    );
  };

  const action = (key, tone, label) => (
    <Hint label={label} onClick={() => onAction(key)}>
      <Keycap tone={tone} pressed={down(key)}>
        {key === "Escape" ? "Esc" : key.length === 1 ? key.toUpperCase() : key}
      </Keycap>
    </Hint>
  );

  return (
    <div role="group" aria-label="Navigation controls"
      className={`absolute bottom-0 right-0 z-50 flex items-center justify-center bg-bg-surface rounded-tl-sm font-mono text-base text-text-primary border border-white/10 select-none w-auto min-w-120 px-7 h-14`}
    >
      <style>{CSS}</style>

      <div
        key={context}
        className="flex items-center space-x-4"
        style={{ animation: "modeIndicatorFadeIn 300ms ease-out" }}
      >
        {context === "globe" && (
          <>
            <div className="relative flex items-center gap-1">
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 bg-bg-surface border border-white/10 border-b-0 rounded-t-sm px-2 pt-2 mb-2">
                {arrow("up")}
              </div>
              {arrow("left")}
              {arrow("down")}
              {arrow("right")}
            </div>
            <span className="text-text-muted whitespace-nowrap">Rotate the Globe</span>
            {action("Escape", "green", "Navigate missions")}
          </>
        )}

        {context === "navigate" && (
          <>
            <Hint label="Move">
              {arrow("left")}
              {arrow("right")}
            </Hint>
            {action("Enter", "primary", "Info")}
            {action("Escape", "green", "Globe view")}
          </>
        )}

        {context === "panel" && (
          <>
            <Hint label="Missions">
              {arrow("left")}
              {arrow("right")}
            </Hint>
            {photoCount > 1 && (
              <Hint label="Photos">
                <button aria-label="Previous photo" onClick={() => onAction("a")} className="hover:brightness-150 active:scale-90">
                  <Keycap tone="green" pressed={down("a")}>A</Keycap>
                </button>
                <button aria-label="Next photo" onClick={() => onAction("d")} className="hover:brightness-150 active:scale-90">
                  <Keycap tone="green" pressed={down("d")}>D</Keycap>
                </button>
              </Hint>
            )}
            {hasLink && action("l", "amber", "Link")}
            {photoCount > 0 && action("e", "primary", "Enlarge")}
            {action("Escape", "red", "Back")}
          </>
        )}

        {context === "link" && (
          <>
            {action("l", "amber", "Back")}
            {action("Enter", "primary", "Open")}
          </>
        )}
        {context === "zoom" && (
          <>
            {photoCount > 1 && (
              <Hint label="Photos">
                {arrow("left")}
                {arrow("right")}
              </Hint>
            )}
            {action("e", "red", "Back")}
          </>
        )}

        {context === "credit" && (
          <>
            {action("h", "amber", "Back")}
            {action("Enter", "primary", "Open")}
          </>
        )}

        {context === "reset" && (
          <>
            {action("r", "amber", "Back")}
            {action("Enter", "primary", "Reset")}
          </>
        )}
      </div>
    </div>
  );
}
