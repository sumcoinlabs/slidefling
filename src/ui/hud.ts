import { penguinButtonHint, quoteIncome, quotePenguin, quoteSlingshot } from "../core/upgrades";
import type { SaveData } from "../core/types";

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing #${id}`);
  return node as T;
}

export class Hud {
  readonly canvas = el<HTMLCanvasElement>("game-canvas");
  readonly hud = el<HTMLDivElement>("hud");
  readonly ageModal = el<HTMLDivElement>("age-modal");
  readonly resultModal = el<HTMLDivElement>("result-modal");
  readonly adModal = el<HTMLDivElement>("ad-modal");
  readonly shop = el<HTMLElement>("shop-drawer");

  showHud(show: boolean): void {
    this.hud.classList.toggle("hidden", !show);
  }

  showAge(show: boolean): void {
    this.ageModal.classList.toggle("hidden", !show);
  }

  showResult(show: boolean): void {
    this.resultModal.classList.toggle("hidden", !show);
  }

  showAd(show: boolean): void {
    this.adModal.classList.toggle("hidden", !show);
  }

  showShop(show: boolean): void {
    this.shop.classList.toggle("hidden", !show);
  }

  setHint(text: string): void {
    el("hint").textContent = text;
  }

  setFlightUi(flying: boolean): void {
    el("speedo").classList.toggle("hidden", !flying);
    el("flight-controls").classList.toggle("hidden", !flying);
  }

  updateSave(save: SaveData, courseName: string, themeName: string, finishZ: number): void {
    el("coin-count").textContent = String(Math.floor(save.coins));
    el("best-distance").textContent = `${Math.floor(save.bestDistance)} m`;
    el("course-name").textContent = courseName;
    el("theme-name").textContent = themeName;
    el("finish-distance").textContent = `Finish ${finishZ} m`;
    el("mute-btn").textContent = save.mute ? "Muted" : "Sound";

    const sling = quoteSlingshot(save);
    const penguin = quotePenguin(save);
    const income = quoteIncome(save);
    el("slingshot-level").textContent = sling.label;
    el("penguin-level").textContent = `${penguin.label} · ${penguinButtonHint(save)}`;
    el("income-level").textContent = income.label;
    el("slingshot-cost").textContent = sling.maxed ? "MAX" : String(sling.cost);
    el("penguin-cost").textContent = penguin.maxed ? "MAX" : String(penguin.cost);
    el("income-cost").textContent = income.maxed ? "MAX" : String(income.cost);

    const turboBtn = el<HTMLButtonElement>("turbo-ad-btn");
    if (save.removeAds) {
      turboBtn.textContent =
        save.fishTurboLevel <= 0 ? "Unlock Fish-Turbo Booster" : `Upgrade Fish-Turbo Lv ${save.fishTurboLevel}`;
    } else {
      turboBtn.textContent =
        save.fishTurboLevel <= 0
          ? "Test Rewarded Ad: Fish-Turbo Booster"
          : `Test Rewarded Ad: Upgrade Fish-Turbo Lv ${save.fishTurboLevel}`;
    }

    const doubleBtn = el<HTMLButtonElement>("double-ad-btn");
    doubleBtn.textContent = save.removeAds ? "Claim 2x Coins" : "Test Rewarded Ad: 2x Coins";

    const note = el("shop-note");
    note.textContent =
      save.ageGroup === "under13"
        ? "Ask a parent before using the shop. All shop buttons are simulated tests. No real money is charged."
        : "All shop buttons are simulated tests. No real money is charged.";
  }

  updateFlight(distance: number, finishZ: number, speed: number): void {
    el("live-distance").textContent = `${Math.floor(distance)} m`;
    el("progress-fill").style.width = `${Math.max(0, Math.min(100, (distance / finishZ) * 100))}%`;
    const kmh = Math.max(0, speed * 3.6);
    el("speed-value").textContent = String(Math.round(kmh));
    el("speed-fill").style.width = `${Math.max(0, Math.min(100, (kmh / 180) * 100))}%`;
  }

  setTurboEnabled(enabled: boolean, charges: number): void {
    const btn = el<HTMLButtonElement>("turbo-btn");
    btn.disabled = !enabled || charges <= 0;
    btn.textContent = enabled ? `Fish-Turbo x${charges}` : "Fish-Turbo locked";
  }

  setResult(options: {
    title: string;
    copy: string;
    cleared: boolean;
    canDouble: boolean;
    hasNext: boolean;
  }): void {
    el("result-title").textContent = options.title;
    el("result-copy").textContent = options.copy;
    el("double-ad-btn").classList.toggle("hidden", !options.canDouble);
    el("next-course-btn").classList.toggle("hidden", !options.hasNext);
  }

  setAdCopy(title: string, copy: string, stage: string, claim: boolean): void {
    el("ad-title").textContent = title;
    el("ad-copy").textContent = copy;
    el("ad-stage").textContent = stage;
    el("ad-claim-btn").classList.toggle("hidden", !claim);
  }
}
