import { useEffect } from "react";
import { AnimationStudio } from "./components/AnimationStudio";
import { GameBoard } from "./components/GameBoard";
import { initY8 } from "./lib/y8";

export default function App() {
  useEffect(() => {
    initY8();
  }, []);

  if (import.meta.env.DEV && new URLSearchParams(window.location.search).has("studio")) {
    return <AnimationStudio />;
  }
  return <GameBoard />;
}