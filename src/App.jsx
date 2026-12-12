import { useState } from "react";
import DesktopOnly from "./components/desktopOnly";
import MarsGlobe from "./components/Globe";
import WelcomeScreen from "./components/WelcomeScreen";
import { Analytics } from "@vercel/analytics/react"

function App() {
  const [globeReady, setGlobeReady] = useState(false);
  const [entered, setEntered] = useState(false);
  // Keep the sky and loader in place if someone enters before Mars is ready.
  const showWelcome = !entered || !globeReady;

  return (
    <>
    <DesktopOnly>
      <WelcomeScreen open={showWelcome} loading={!globeReady} onClose={() => setEntered(true)} />

      <main inert={showWelcome} className="isolate w-screen h-screen overflow-hidden bg-bg-primary">
        <MarsGlobe keyboardEnabled={!showWelcome} onReadyChange={setGlobeReady} />
      </main>
      
    </DesktopOnly>
    <Analytics />
    </>
  );
}

export default App;
