import * as THREE from "three";
import { GameAudio } from "../audio/sfx";
import { themeForCourse } from "../core/evolution";
import { getCourse, nextCourseId, terrainHeight } from "../core/levels";
import {
  applySlingshotPose,
  collectRings,
  createBody,
  hitObstacles,
  launchFromSlingshot,
  reachedFinish,
  speedOf,
  stepBody,
} from "../core/physics";
import { loadSave, recordDistance, unlockCourse, writeSave } from "../core/save";
import type { BodyState, GamePhase, SaveData } from "../core/types";
import {
  applyIncome,
  applyPenguin,
  applySlingshot,
  coinsForRun,
  computeFlightStats,
  turboCharges,
} from "../core/upgrades";
import { Controls } from "../input/controls";
import { createPenguin, type PenguinView } from "../render/penguin";
import { createSlingshot, type SlingshotView } from "../render/slingshot";
import { createWorld, type WorldView } from "../render/world";
import { Hud } from "../ui/hud";

type AdKind = "double" | "turbo";

export class Game {
  readonly debug: {
    getState: () => Record<string, unknown>;
    setAge: (age: "under16" | "16plus") => void;
    addCoins: (amount: number) => void;
    buyPenguin: () => boolean;
    launch: (pull?: number) => void;
    setFlightInput: (pitch: number, steer: number) => void;
    skipToAim: () => void;
  };

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(62, 1, 0.1, 500);
  private readonly hud = new Hud();
  private readonly audio = new GameAudio();
  private readonly controls: Controls;
  private readonly hemi = new THREE.HemisphereLight(0xf4fbff, 0x8fb4c4, 1.35);
  private readonly sun = new THREE.DirectionalLight(0xfff6e8, 1.45);
  private save: SaveData;
  private phase: GamePhase = "boot";
  private world: WorldView | null = null;
  private penguin: PenguinView;
  private slingshot: SlingshotView;
  private body: BodyState;
  private collected = new Set<number>();
  private ringsThisRun = 0;
  private coinsThisRun = 0;
  private doubled = false;
  private turboLeft = 0;
  private runTime = 0;
  private lastTs = 0;
  private pendingAd: AdKind | null = null;
  private adTimer = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene.add(this.hemi, this.sun);
    this.sun.position.set(-18, 28, -10);
    this.save = loadSave(window.localStorage);
    this.audio.setMuted(this.save.mute);
    const course = getCourse(this.save.currentCourse);
    this.body = createBody(course);
    this.penguin = createPenguin(themeForCourse(course.id));
    this.slingshot = createSlingshot();
    this.scene.add(this.penguin.group, this.slingshot.group);
    this.controls = new Controls(canvas);
    this.bindUi();
    this.rebuildWorld();
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.canvas.addEventListener("pointerdown", (event) => this.onCanvasDown(event));
    this.canvas.addEventListener("pointerup", () => this.onCanvasUp());
    this.preventMobileGestures();

    this.debug = {
      getState: () => ({
        phase: this.phase,
        coins: this.save.coins,
        gear: this.save.penguinGear[this.save.currentCourse],
        course: this.save.currentCourse,
        distance: this.body.distance,
        z: this.body.z,
        speed: speedOf(this.body),
        slingshot: this.save.slingshotLevel,
        income: this.save.incomeLevel,
        age: this.save.ageGroup,
        turbo: this.save.fishTurboLevel,
        best: this.save.bestDistance,
      }),
      setAge: (age) => this.chooseAge(age),
      addCoins: (amount) => {
        this.save = { ...this.save, coins: this.save.coins + amount };
        this.persist();
        this.refreshHud();
      },
      buyPenguin: () => this.buy("penguin"),
      launch: (pull = 1) => this.launch(pull),
      setFlightInput: (pitch, steer) => {
        this.controls.pitch = pitch;
        this.controls.steer = steer;
      },
      skipToAim: () => this.resetToAim(),
    };
  }

  start(): void {
    if (this.save.ageGroup) {
      this.hud.showAge(false);
      this.hud.showHud(true);
      this.resetToAim();
    } else {
      this.hud.showAge(true);
      this.hud.showHud(false);
    }
    this.lastTs = performance.now();
    requestAnimationFrame((ts) => this.frame(ts));
  }

  private bindUi(): void {
    document.getElementById("age-continue")?.addEventListener("click", () => {
      const box = document.getElementById("age-16plus") as HTMLInputElement | null;
      this.chooseAge(box?.checked ?? true ? "16plus" : "under16");
    });
    document.getElementById("mute-btn")?.addEventListener("click", () => {
      this.audio.unlock();
      this.save = { ...this.save, mute: !this.save.mute };
      this.audio.setMuted(this.save.mute);
      this.persist();
      this.refreshHud();
    });
    document.getElementById("shop-btn")?.addEventListener("click", () => {
      this.audio.click();
      this.hud.showShop(true);
    });
    document.getElementById("shop-close")?.addEventListener("click", () => this.hud.showShop(false));
    document.getElementById("buy-slingshot")?.addEventListener("click", () => this.buy("slingshot"));
    document.getElementById("buy-penguin")?.addEventListener("click", () => this.buy("penguin"));
    document.getElementById("buy-income")?.addEventListener("click", () => this.buy("income"));
    document.getElementById("again-btn")?.addEventListener("click", () => {
      this.hud.showResult(false);
      this.resetToAim();
    });
    document.getElementById("next-course-btn")?.addEventListener("click", () => this.goNextCourse());
    document.getElementById("double-ad-btn")?.addEventListener("click", () => this.requestAd("double"));
    document.getElementById("turbo-ad-btn")?.addEventListener("click", () => this.requestAd("turbo"));
    document.getElementById("ad-claim-btn")?.addEventListener("click", () => this.claimAd());
    document.getElementById("turbo-btn")?.addEventListener("click", () => {
      if (this.phase === "flight" && this.turboLeft > 0) {
        this.controls.boost = true;
        this.body.boostLeft = 1.5;
        this.turboLeft -= 1;
        this.audio.boost();
        this.hud.setTurboEnabled(this.save.fishTurboLevel > 0, this.turboLeft);
        window.setTimeout(() => {
          this.controls.boost = false;
        }, 1500);
      }
    });
    document.getElementById("buy-remove-ads")?.addEventListener("click", () => this.buyShop("remove"));
    document.getElementById("buy-starter")?.addEventListener("click", () => this.buyShop("starter"));
    document.getElementById("buy-coins-s")?.addEventListener("click", () => this.buyShop("coins-s"));
    document.getElementById("buy-coins-m")?.addEventListener("click", () => this.buyShop("coins-m"));
    document.getElementById("buy-coins-l")?.addEventListener("click", () => this.buyShop("coins-l"));
  }

  private chooseAge(age: "under16" | "16plus"): void {
    this.audio.unlock();
    this.audio.click();
    this.save = { ...this.save, ageGroup: age };
    this.persist();
    this.hud.showAge(false);
    this.hud.showHud(true);
    this.resetToAim();
  }

  private buy(kind: "slingshot" | "penguin" | "income"): boolean {
    if (this.phase !== "aim" && this.phase !== "result") return false;
    this.audio.unlock();
    const before = this.save;
    if (kind === "slingshot") this.save = applySlingshot(this.save);
    if (kind === "penguin") this.save = applyPenguin(this.save);
    if (kind === "income") this.save = applyIncome(this.save);
    if (this.save === before) {
      this.audio.deny();
      return false;
    }
    this.audio.upgrade();
    this.persist();
    this.syncPenguin();
    this.refreshHud();
    return true;
  }

  private buyShop(kind: "remove" | "starter" | "coins-s" | "coins-m" | "coins-l"): void {
    this.audio.unlock();
    if (kind === "remove") this.save = { ...this.save, removeAds: true };
    if (kind === "starter" && !this.save.starterPackOwned) {
      this.save = {
        ...this.save,
        starterPackOwned: true,
        coins: this.save.coins + 500,
        slingshotLevel: this.save.slingshotLevel + 3,
        incomeLevel: this.save.incomeLevel + 2,
      };
    }
    if (kind === "coins-s") this.save = { ...this.save, coins: this.save.coins + 250 };
    if (kind === "coins-m") this.save = { ...this.save, coins: this.save.coins + 800 };
    if (kind === "coins-l") this.save = { ...this.save, coins: this.save.coins + 2000 };
    this.audio.coin();
    this.persist();
    this.refreshHud();
  }

  private requestAd(kind: AdKind): void {
    this.audio.unlock();
    this.audio.click();
    if (kind === "double" && (this.doubled || this.coinsThisRun <= 0)) return;
    if (this.save.removeAds) {
      this.pendingAd = kind;
      this.claimAd();
      return;
    }
    this.pendingAd = kind;
    this.adTimer = 2;
    this.hud.setAdCopy(
      "Test Rewarded Ad",
      kind === "double"
        ? "This simulated ad doubles the fish coins from the last run."
        : "This simulated ad unlocks or upgrades the Fish-Turbo Booster.",
      "Test ad playing… 2",
      false,
    );
    this.hud.showAd(true);
  }

  private claimAd(): void {
    if (!this.pendingAd) return;
    if (this.pendingAd === "double" && !this.doubled) {
      this.save = { ...this.save, coins: this.save.coins + this.coinsThisRun };
      this.doubled = true;
      this.audio.coin();
    }
    if (this.pendingAd === "turbo") {
      this.save = { ...this.save, fishTurboLevel: this.save.fishTurboLevel + 1 };
      this.audio.upgrade();
    }
    this.pendingAd = null;
    this.hud.showAd(false);
    this.persist();
    this.refreshHud();
  }

  private goNextCourse(): void {
    const next = nextCourseId(this.save.currentCourse);
    if (!next || !this.save.unlockedCourses.includes(next)) return;
    this.save = { ...this.save, currentCourse: next };
    this.persist();
    this.rebuildWorld();
    this.hud.showResult(false);
    this.resetToAim();
  }

  private rebuildWorld(): void {
    if (this.world) {
      this.scene.remove(this.world.group);
      this.world.dispose();
    }
    const course = getCourse(this.save.currentCourse);
    this.world = createWorld(course);
    this.scene.add(this.world.group);
    this.scene.fog = new THREE.Fog(course.fogColor, 140, 420);
    this.scene.background = new THREE.Color(course.skyBottom);
    const slingZ = 0;
    const slingY = terrainHeight(0, slingZ, course);
    this.slingshot.group.position.set(0, slingY, slingZ);
    this.syncPenguin();
    this.refreshHud();
  }

  private syncPenguin(): void {
    const course = getCourse(this.save.currentCourse);
    this.penguin.setTheme(themeForCourse(course.id));
    this.penguin.setGear(this.save.penguinGear[course.id] ?? 0);
  }

  private resetToAim(): void {
    const course = getCourse(this.save.currentCourse);
    this.body = createBody(course);
    applySlingshotPose(this.body, course, 0, 0);
    this.collected = new Set();
    this.ringsThisRun = 0;
    this.coinsThisRun = 0;
    this.doubled = false;
    this.turboLeft = turboCharges(this.save.fishTurboLevel);
    this.runTime = 0;
    this.phase = "aim";
    this.world?.rings.forEach((ring) => {
      ring.visible = true;
    });
    this.hud.setFlightUi(false);
    this.hud.setHint("Drag back on the slingshot and release to launch");
    this.hud.showResult(false);
    this.refreshHud();
    this.placeActors();
  }

  private onCanvasDown(event: PointerEvent): void {
    this.audio.unlock();
    if (this.phase === "aim") {
      this.phase = "drag";
      this.controls.beginAim(event);
      this.hud.setHint("Pull back, then release");
    } else if (this.phase === "flight") {
      this.controls.beginFlight(event);
    }
  }

  private onCanvasUp(): void {
    if (this.phase === "drag") {
      const pull = this.controls.pull;
      this.controls.endPointer();
      this.audio.setStretch(0);
      if (pull >= 0.12) this.launch(pull);
      else {
        this.phase = "aim";
        applySlingshotPose(this.body, getCourse(this.save.currentCourse), 0, 0);
        this.hud.setHint("Drag back on the slingshot and release to launch");
      }
    }
  }

  private launch(pull: number): void {
    if (this.phase !== "aim" && this.phase !== "drag") return;
    const course = getCourse(this.save.currentCourse);
    const stats = this.stats();
    applySlingshotPose(this.body, course, pull, this.controls.lateral);
    launchFromSlingshot(this.body, stats, pull);
    this.phase = "flight";
    this.runTime = 0;
    this.audio.launch();
    this.hud.setFlightUi(true);
    this.hud.setHint("Dip to gain speed, pull up to glide, steer around ice");
    this.hud.setTurboEnabled(this.save.fishTurboLevel > 0, this.turboLeft);
  }

  private stats() {
    const course = this.save.currentCourse;
    return computeFlightStats(
      this.save.slingshotLevel,
      this.save.penguinGear[course] ?? 0,
      course,
      this.save.fishTurboLevel,
    );
  }

  private finishRun(cleared: boolean): void {
    if (this.phase !== "flight") return;
    this.phase = "result";
    this.audio.setWind(0, false);
    this.audio.land();
    const course = getCourse(this.save.currentCourse);
    this.coinsThisRun = coinsForRun(this.body.distance, this.ringsThisRun, this.save.incomeLevel);
    this.save = recordDistance(
      { ...this.save, coins: this.save.coins + this.coinsThisRun },
      course.id,
      this.body.distance,
    );
    if (cleared) {
      this.audio.finish();
      const next = nextCourseId(course.id);
      if (next) this.save = unlockCourse(this.save, next);
    }
    this.persist();
    this.refreshHud();
    this.hud.setFlightUi(false);
    const next = nextCourseId(course.id);
    this.hud.setResult({
      title: cleared ? "Finish arch cleared!" : "The slide is over",
      copy: `You traveled ${Math.floor(this.body.distance)} m, caught ${this.ringsThisRun} fish rings, and earned ${this.coinsThisRun} coins.`,
      cleared,
      canDouble: this.coinsThisRun > 0,
      hasNext: Boolean(cleared && next && this.save.unlockedCourses.includes(next)),
    });
    this.hud.showResult(true);
  }

  private frame(ts: number): void {
    const dt = Math.min(0.033, (ts - this.lastTs) / 1000 || 0.016);
    this.lastTs = ts;
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame((next) => this.frame(next));
  }

  private update(dt: number): void {
    const course = getCourse(this.save.currentCourse);
    this.world?.update(performance.now() / 1000);

    if (this.pendingAd && this.adTimer > 0) {
      this.adTimer -= dt;
      const left = Math.max(0, Math.ceil(this.adTimer));
      this.hud.setAdCopy(
        "Test Rewarded Ad",
        this.pendingAd === "double"
          ? "This simulated ad doubles the fish coins from the last run."
          : "This simulated ad unlocks or upgrades the Fish-Turbo Booster.",
        left > 0 ? `Test ad playing… ${left}` : "Reward ready",
        left <= 0,
      );
    }

    if (this.phase === "drag") {
      applySlingshotPose(this.body, course, this.controls.pull, this.controls.lateral);
      this.audio.setStretch(this.controls.pull);
    }

    if (this.phase === "flight") {
      this.runTime += dt;
      const input = this.controls.flightInput();
      stepBody(this.body, input, this.stats(), course, dt);
      const gained = collectRings(this.body, course.rings, this.collected);
      if (gained.length) {
        this.ringsThisRun += gained.length;
        gained.forEach((index) => this.world?.setCollected(index));
        this.audio.ring();
      }
      if (hitObstacles(this.body, course.obstacles, course)) this.audio.bump();
      this.audio.setWind(speedOf(this.body), true);
      this.hud.updateFlight(this.body.distance, course.finishZ, speedOf(this.body));
      if (reachedFinish(this.body, course)) this.finishRun(true);
      else if (this.body.stopped || this.runTime > 42) this.finishRun(false);
    }

    this.placeActors();
    this.updateCamera(dt);
    this.penguin.update(performance.now() / 1000, this.phase === "flight", speedOf(this.body));
  }

  private placeActors(): void {
    this.penguin.group.position.set(this.body.x, this.body.y, this.body.z);
    this.penguin.group.rotation.set(this.body.pitch, this.body.yaw, this.body.roll);
    const pouch = new THREE.Vector3(this.body.x, this.body.y - 0.15, this.body.z);
    this.slingshot.setPull(pouch);
    this.slingshot.group.visible = this.phase === "aim" || this.phase === "drag" || this.body.z < 8;
  }

  private updateCamera(dt: number): void {
    const lookAhead = this.phase === "flight" ? 13 : 15;
    const back = this.phase === "flight" ? 8.4 : 9.8;
    const height = this.phase === "flight" ? 4.2 : 5.4;
    const yaw = this.body.yaw;
    const desired = new THREE.Vector3(
      this.body.x - Math.sin(yaw) * back,
      this.body.y + height,
      this.body.z - Math.cos(yaw) * back,
    );
    if (this.camera.position.lengthSq() < 0.01) this.camera.position.copy(desired);
    else this.camera.position.lerp(desired, 1 - Math.pow(0.0015, dt));
    const look = new THREE.Vector3(
      this.body.x + Math.sin(yaw) * lookAhead,
      this.body.y + 0.35,
      this.body.z + Math.cos(yaw) * lookAhead,
    );
    this.camera.lookAt(look);
  }

  private refreshHud(): void {
    const course = getCourse(this.save.currentCourse);
    this.hud.updateSave(this.save, course.name, course.themeName, course.finishZ);
    this.hud.updateFlight(this.phase === "flight" ? this.body.distance : 0, course.finishZ, 0);
  }

  private persist(): void {
    writeSave(window.localStorage, this.save);
  }

  private resize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private preventMobileGestures(): void {
    const block = (event: Event) => event.preventDefault();
    document.addEventListener("gesturestart", block);
    document.addEventListener(
      "touchmove",
      (event) => {
        if (event.touches.length > 1) event.preventDefault();
      },
      { passive: false },
    );
  }
}
