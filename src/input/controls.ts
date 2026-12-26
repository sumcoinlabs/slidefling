import type { FlightInput } from "../core/types";

export class Controls {
  pitch = 0;
  steer = 0;
  boost = false;
  dragging = false;
  pull = 0;
  lateral = 0;
  pointerId: number | null = null;
  private keys = new Set<string>();
  private startX = 0;
  private startY = 0;
  private lastX = 0;
  private lastY = 0;
  private flightDrag = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    canvas.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("pointercancel", this.onPointerUp);
  }

  flightInput(): FlightInput {
    let pitch = this.pitch;
    let steer = this.steer;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) pitch += 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) pitch -= 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) steer -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) steer += 1;
    const boost = this.boost || this.keys.has("Space");
    return {
      pitch: Math.max(-1, Math.min(1, pitch)),
      steer: Math.max(-1, Math.min(1, steer)),
      boost,
    };
  }

  beginAim(event: PointerEvent): void {
    this.dragging = true;
    this.pointerId = event.pointerId;
    this.startX = event.clientX;
    this.startY = event.clientY;
    this.pull = 0;
    this.lateral = 0;
  }

  beginFlight(event: PointerEvent): void {
    this.flightDrag = true;
    this.pointerId = event.pointerId;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
  }

  endPointer(): void {
    this.dragging = false;
    this.flightDrag = false;
    this.pointerId = null;
    this.pitch = 0;
    this.steer = 0;
  }

  private onKeyDown = (event: KeyboardEvent) => {
    this.keys.add(event.code);
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
      event.preventDefault();
    }
  };

  private onKeyUp = (event: KeyboardEvent) => {
    this.keys.delete(event.code);
  };

  private onPointerDown = (event: PointerEvent) => {
    this.canvas.setPointerCapture?.(event.pointerId);
  };

  private onPointerMove = (event: PointerEvent) => {
    if (this.pointerId !== null && event.pointerId !== this.pointerId) return;
    if (this.dragging) {
      const dx = event.clientX - this.startX;
      const dy = event.clientY - this.startY;
      this.pull = Math.max(0, Math.min(1, dy / 150));
      this.lateral = Math.max(-1, Math.min(1, dx / 120));
    } else if (this.flightDrag) {
      const dx = event.clientX - this.lastX;
      const dy = event.clientY - this.lastY;
      this.steer = Math.max(-1, Math.min(1, this.steer + dx / 80));
      this.pitch = Math.max(-1, Math.min(1, this.pitch - dy / 80));
      this.lastX = event.clientX;
      this.lastY = event.clientY;
    }
  };

  private onPointerUp = (event: PointerEvent) => {
    if (this.pointerId !== null && event.pointerId !== this.pointerId) return;
    this.endPointer();
  };
}
