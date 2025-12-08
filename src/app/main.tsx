import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./styles/index.css";
// import { initSentry } from "./lib/sentry";

// Инициализируем Sentry/GlitchTip для отслеживания ошибок
// initSentry();

createRoot(document.getElementById("root")!).render(<App />);
