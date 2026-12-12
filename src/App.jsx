import { useState } from "react";
import DesktopOnly from "./components/desktopOnly";
import MarsGlobe from "./components/Globe";
import WelcomeScreen from "./components/WelcomeScreen";
import { Analytics } from "@vercel/analytics/react"

function App() {
  const [showWelcome, setShowWelcome] = useState(true);

  return (
    <>
    <DesktopOnly>
      {showWelcome && (
        <WelcomeScreen onClose={() => setShowWelcome(false)} />
      )}

      <main inert={showWelcome} className="isolate w-screen h-screen overflow-hidden bg-bg-primary">
        <MarsGlobe keyboardEnabled={!showWelcome} />
      </main>
      
    </DesktopOnly>
    <Analytics />
    </>
  );
}

export default App;
