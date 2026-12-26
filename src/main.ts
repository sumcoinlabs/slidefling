import "./style.css";
import { Game } from "./game/Game";

const canvas = document.getElementById("game-canvas");
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("SlideFling canvas missing");
}

const game = new Game(canvas);
game.start();

declare global {
  interface Window {
    __slidefling?: Game["debug"];
  }
}

window.__slidefling = game.debug;
