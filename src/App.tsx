import { AnimationStudio } from "./components/AnimationStudio";
import { GameBoard } from "./components/GameBoard";

export default function App() {
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).has("studio")) {
    return <AnimationStudio />;
  }
  return <GameBoard />;
}