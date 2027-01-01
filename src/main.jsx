import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

// Garde l'appli sur le téléphone pour l'ouvrir sans réseau.
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});

createRoot(document.getElementById("root")).render(<App />);
