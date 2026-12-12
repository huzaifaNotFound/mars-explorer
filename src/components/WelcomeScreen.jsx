import { useEffect, useRef } from "react";
import missions from "../assets/surfacemissions.json";
import "./welcome.css";

export default function WelcomeScreen({ open, loading, onClose }) {
  const enterButton = useRef(null);

  useEffect(() => {
    if (!open) return;
    function handleKey(event) {
      if (event.key === "Tab") enterButton.current?.focus();
      if (event.key === "Escape" || event.key === "Enter") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  return (
    <section className="welcome" aria-labelledby="welcome-title" hidden={!open} inert={!open}>
      <div className="welcome-content">
        <h1 id="welcome-title">
          <span className="sr-only">Mars Explorer</span>
          <svg aria-hidden="true" className="welcome-mars" viewBox="0 0 526 80" fill="currentColor">
            <path d="M0 78V2H17L58 51 99 2H116V78H98V27L58 74 18 27V78Z" />
            <path d="M138 78 188 2H208L258 78H236L198 19 160 78Z" />
            <path fillRule="evenodd" d="M282 78V2H361C399 2 400 50 369 54L398 78H370L342 55H300V78ZM300 17V40H359C377 40 377 17 359 17Z" />
            <path d="M521 2V17H441C429 17 429 32 441 32H499C533 32 533 78 499 78H417V63H498C510 63 510 47 498 47H440C407 47 407 2 440 2Z" />
          </svg>
          <span className="welcome-explorer" aria-hidden="true">Explorer</span>
        </h1>
        <p>
          Follow {missions.length} missions to the surface of Mars, from the first landers to today’s rovers.
        </p>
        <div className="welcome-action">
          <button ref={enterButton} type="button" onClick={onClose} className="welcome-enter">
            Explore missions
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
              <path d="M2 12h19m-7-7 7 7-7 7" />
            </svg>
          </button>
          <div className="welcome-progress" role="progressbar" aria-label="Loading Mars" aria-hidden={!loading} />
        </div>
      </div>
    </section>
  );
}
