import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Flag,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Volume2,
  VolumeX,
  Trophy,
  Timer,
  Star,
  Zap,
  MousePointer2,
  ArrowLeftRight,
} from 'lucide-react';
import { spaceAudio } from '../lib/audio';

const SPACE_BACKDROP_SRC = '/src/assets/images/space_backdrop_1797931482919.jpg';
const CAT_SPRITE_SRC = '/src/assets/images/yellow_cat_astronaut_1797931484512.jpg';

const CANVAS_W = 640;
const CANVAS_H = 480;
const GAME_DURATION = 45;
const START_LIVES = 3;
const HIGH_SCORE_KEY = 'yulduz_ovchisi_rekord_v1';

export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
export type ControlMode = 'auto' | 'mouse' | 'keyboard';

export interface BonusSettings {
  combo: boolean;
  shield: boolean;
  waves: boolean;
  popScale: boolean;
}

interface StarEntity {
  id: number;
  x: number;
  y: number;
  vy: number;
  radius: number;
  kind: 'normal' | 'golden';
  angle: number;
  spin: number;
  shimmer: number;
}

interface MeteorEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  spin: number;
  craters: Array<{ ox: number; oy: number; r: number }>;
}

interface ShieldOrb {
  x: number;
  y: number;
  vy: number;
  radius: number;
  pulse: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface HudSnapshot {
  state: GameState;
  score: number;
  highScore: number;
  isNewRecord: boolean;
  timeLeft: number;
  lives: number;
  wave: number;
  speedMult: number;
  hasShield: boolean;
  comboCount: number;
  comboActiveTime: number;
  speedBoostTime: number;
  starsCollected: number;
  goldenCollected: number;
  maxComboStreak: number;
  shieldsBlocked: number;
  waveBannerText: string;
}

const INITIAL_HUD: HudSnapshot = {
  state: 'TITLE_MENU',
  score: 0,
  highScore: 0,
  isNewRecord: false,
  timeLeft: GAME_DURATION,
  lives: START_LIVES,
  wave: 1,
  speedMult: 1,
  hasShield: false,
  comboCount: 0,
  comboActiveTime: 0,
  speedBoostTime: 0,
  starsCollected: 0,
  goldenCollected: 0,
  maxComboStreak: 0,
  shieldsBlocked: 0,
  waveBannerText: '',
};

interface SpaceGameStageProps {
  onStartRequestRef?: React.MutableRefObject<(() => void) | null>;
}

function readStoredHighScore(): number {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveStoredHighScore(value: number) {
  try {
    window.localStorage.setItem(HIGH_SCORE_KEY, String(value));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export const SpaceGameStage: React.FC<SpaceGameStageProps> = ({ onStartRequestRef }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const bgLoadedRef = useRef(false);

  const [muted, setMuted] = useState(false);
  const [controlMode, setControlMode] = useState<ControlMode>('auto');
  const [bonuses, setBonuses] = useState<BonusSettings>({
    combo: true,
    shield: true,
    waves: true,
    popScale: true,
  });

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    highScore: readStoredHighScore(),
  }));

  const bonusesRef = useRef(bonuses);
  bonusesRef.current = bonuses;
  const controlModeRef = useRef(controlMode);
  controlModeRef.current = controlMode;

  // Mutable simulation state kept in ref for 60fps canvas rendering without React re-renders
  const simRef = useRef({
    state: 'TITLE_MENU' as GameState,
    score: 0,
    highScore: readStoredHighScore(),
    isNewRecord: false,
    timeLeft: GAME_DURATION,
    lives: START_LIVES,
    wave: 1,
    speedTier: 0,
    speedBoostTime: 0,
    hasShield: false,
    shieldSpawnTimer: 15,
    shieldOrb: null as ShieldOrb | null,
    invulnTime: 0,
    hitFlash: 0,
    shakeTime: 0,
    waveBannerTimer: 0,
    waveBannerText: '',
    // Cat
    catX: CANVAS_W / 2,
    catY: CANVAS_H - 92,
    catVx: 0,
    catVy: 0,
    catFacing: 1 as 1 | -1,
    catScale: 1,
    catScaleTarget: 1,
    catBob: 0,
    // Input
    mouseActive: false,
    mouseX: CANVAS_W / 2,
    mouseY: CANVAS_H - 92,
    keys: new Set<string>(),
    // Entities
    nextId: 1,
    stars: [] as StarEntity[],
    meteors: [] as MeteorEntity[],
    particles: [] as Particle[],
    floaters: [] as FloatingText[],
    starSpawnTimer: 0.45,
    meteorSpawnTimer: 1.0,
    // Combo tracking
    recentStarTimes: [] as number[],
    comboActiveTime: 0,
    currentStreak: 0,
    maxComboStreak: 0,
    starsCollected: 0,
    goldenCollected: 0,
    shieldsBlocked: 0,
    elapsedPlayTime: 0,
    hudSyncAccum: 0,
  });

  const syncHud = useCallback(() => {
    const s = simRef.current;
    const speedMult = Number((1 + s.speedTier * 0.22 + (s.wave - 1) * 0.12).toFixed(1));
    setHud({
      state: s.state,
      score: s.score,
      highScore: s.highScore,
      isNewRecord: s.isNewRecord,
      timeLeft: Math.max(0, s.timeLeft),
      lives: s.lives,
      wave: s.wave,
      speedMult,
      hasShield: s.hasShield,
      comboCount: s.recentStarTimes.length,
      comboActiveTime: Math.max(0, s.comboActiveTime),
      speedBoostTime: Math.max(0, s.speedBoostTime),
      starsCollected: s.starsCollected,
      goldenCollected: s.goldenCollected,
      maxComboStreak: s.maxComboStreak,
      shieldsBlocked: s.shieldsBlocked,
      waveBannerText: s.waveBannerTimer > 0 ? s.waveBannerText : '',
    });
  }, []);

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 12, speed = 135) => {
    const s = simRef.current;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.85);
      s.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 2.5 + Math.random() * 3.5,
        color,
      });
    }
  }, []);

  const spawnFloater = useCallback((x: number, y: number, text: string, color: string) => {
    simRef.current.floaters.push({
      x,
      y,
      vy: -48,
      text,
      color,
      life: 0.95,
      maxLife: 0.95,
    });
  }, []);

  const finishGame = useCallback(
    (finalState: 'VICTORY' | 'GAME_OVER') => {
      const s = simRef.current;
      s.state = finalState;
      if (s.score > s.highScore) {
        s.highScore = s.score;
        s.isNewRecord = true;
        saveStoredHighScore(s.score);
      }
      if (finalState === 'VICTORY') {
        spaceAudio.victory();
      } else {
        spaceAudio.gameOver();
      }
      syncHud();
    },
    [syncHud]
  );

  const startGame = useCallback(() => {
    const s = simRef.current;
    s.state = 'PLAYING';
    s.score = 0;
    s.isNewRecord = false;
    s.timeLeft = GAME_DURATION;
    s.lives = START_LIVES;
    s.wave = 1;
    s.speedTier = 0;
    s.speedBoostTime = 0;
    s.hasShield = false;
    s.shieldSpawnTimer = 15;
    s.shieldOrb = null;
    s.invulnTime = 0;
    s.hitFlash = 0;
    s.shakeTime = 0;
    s.waveBannerTimer = 1.6;
    s.waveBannerText = '1-bosqich: Olg‘a!';
    s.catX = CANVAS_W / 2;
    s.catY = CANVAS_H - 96;
    s.catVx = 0;
    s.catVy = 0;
    s.catFacing = 1;
    s.catScale = 1;
    s.catScaleTarget = 1;
    s.mouseX = CANVAS_W / 2;
    s.mouseY = CANVAS_H - 96;
    s.mouseActive = false;
    s.stars = [];
    s.meteors = [];
    s.particles = [];
    s.floaters = [];
    s.starSpawnTimer = 0.25;
    s.meteorSpawnTimer = 1.1;
    s.recentStarTimes = [];
    s.comboActiveTime = 0;
    s.currentStreak = 0;
    s.maxComboStreak = 0;
    s.starsCollected = 0;
    s.goldenCollected = 0;
    s.shieldsBlocked = 0;
    s.elapsedPlayTime = 0;
    s.hudSyncAccum = 0;
    spaceAudio.start();
    syncHud();
  }, [syncHud]);

  const togglePause = useCallback(() => {
    const s = simRef.current;
    if (s.state === 'PLAYING') {
      s.state = 'PAUSED';
      syncHud();
    } else if (s.state === 'PAUSED') {
      s.state = 'PLAYING';
      syncHud();
    }
  }, [syncHud]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      spaceAudio.setMuted(next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (onStartRequestRef) {
      onStartRequestRef.current = startGame;
    }
  }, [onStartRequestRef, startGame]);

  // Preload background artwork
  useEffect(() => {
    const img = new Image();
    img.src = SPACE_BACKDROP_SRC;
    img.onload = () => {
      bgImgRef.current = img;
      bgLoadedRef.current = true;
    };
  }, []);

  // Keyboard listeners
  useEffect(() => {
    const isArrow = (k: string) =>
      k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown';

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      if (isArrow(key) && simRef.current.state === 'PLAYING') {
        e.preventDefault();
      }
      if (key === ' ' && (simRef.current.state === 'PLAYING' || simRef.current.state === 'PAUSED')) {
        if (document.activeElement?.tagName !== 'BUTTON') {
          e.preventDefault();
          togglePause();
        }
        return;
      }
      if (key.toLowerCase() === 'r' && (simRef.current.state === 'GAME_OVER' || simRef.current.state === 'VICTORY')) {
        startGame();
        return;
      }
      simRef.current.keys.add(key.toLowerCase());
      if (isArrow(key) || ['w', 'a', 's', 'd'].includes(key.toLowerCase())) {
        simRef.current.mouseActive = false;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current.keys.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [startGame, togglePause]);

  const updatePointerPos = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    simRef.current.mouseX = Math.max(28, Math.min(CANVAS_W - 28, (clientX - rect.left) * scaleX));
    simRef.current.mouseY = Math.max(38, Math.min(CANVAS_H - 36, (clientY - rect.top) * scaleY));
    simRef.current.mouseActive = true;
  };

  // Main animation & physics loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const drawStarShape = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      spikes: number,
      outerR: number,
      innerR: number
    ) => {
      let rot = (Math.PI / 2) * 3;
      const step = Math.PI / spikes;
      ctx.beginPath();
      ctx.moveTo(cx, cy - outerR);
      for (let i = 0; i < spikes; i++) {
        ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
        rot += step;
        ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
        rot += step;
      }
      ctx.closePath();
    };

    const drawCatAstronaut = (ctx: CanvasRenderingContext2D, s: typeof simRef.current, nowSec: number) => {
      // Invulnerability blink frame
      if (s.invulnTime > 0 && Math.floor(s.invulnTime * 14) % 2 === 0) {
        ctx.globalAlpha = 0.35;
      }

      ctx.save();
      const bob = Math.sin(nowSec * 5.2) * (s.state === 'TITLE_MENU' ? 5 : 2.5);
      ctx.translate(s.catX, s.catY + bob);
      // Left-right rotation style ONLY (never upside down!)
      ctx.scale(s.catFacing * s.catScale, s.catScale);

      // Subtle tilt based on horizontal speed
      const tilt = Math.max(-0.18, Math.min(0.18, s.catVx * 0.00045 * s.catFacing));
      ctx.rotate(tilt);

      // Jetpack flame trail
      const movingFast = s.speedBoostTime > 0 || Math.hypot(s.catVx, s.catVy) > 90;
      const flameLen = (movingFast ? 24 : 13) + Math.sin(nowSec * 38) * 5;
      const flameColor = s.speedBoostTime > 0 ? '#38BDF8' : '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(-21, 10);
      ctx.lineTo(-30 - flameLen, 16);
      ctx.lineTo(-19, 22);
      ctx.closePath();
      ctx.fillStyle = flameColor;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-20, 12);
      ctx.lineTo(-24 - flameLen * 0.58, 16);
      ctx.lineTo(-19, 20);
      ctx.closePath();
      ctx.fillStyle = '#FEF3C7';
      ctx.fill();

      // Tail
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, 15);
      ctx.quadraticCurveTo(-30, 18 + Math.sin(nowSec * 7) * 5, -28, 2);
      ctx.stroke();

      // Jetpack body
      ctx.fillStyle = '#EA580C';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-24, 0, 12, 22, 4);
      ctx.fill();
      ctx.stroke();

      // Cat Body (yellow)
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.ellipse(-2, 14, 16, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Chest stripe/fur patch
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.ellipse(5, 16, 8, 9, 0.15, 0, Math.PI * 2);
      ctx.fill();

      // Little astronaut paws
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.ellipse(10, 21, 6, 4.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // White spacesuit collar
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.ellipse(1, 5, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-3, 4, 8, 4);

      // Cat Head
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(2, -10, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Ears
      ctx.beginPath();
      ctx.moveTo(-9, -20);
      ctx.lineTo(-11, -30);
      ctx.lineTo(-1, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(6, -24);
      ctx.lineTo(13, -30);
      ctx.lineTo(14, -19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pink inner ear
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.moveTo(-8, -21);
      ctx.lineTo(-9, -26.5);
      ctx.lineTo(-3, -23);
      ctx.closePath();
      ctx.fill();

      // Eyes
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(8, -11, 2.8, 0, Math.PI * 2);
      ctx.arc(-1, -11, 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Eye shine
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(9, -12, 1.1, 0, Math.PI * 2);
      ctx.arc(0, -12, 0.9, 0, Math.PI * 2);
      ctx.fill();

      // Happy cheeks & smile
      ctx.fillStyle = 'rgba(251, 113, 133, 0.65)';
      ctx.beginPath();
      ctx.ellipse(12, -7, 3, 1.8, 0, 0, Math.PI * 2);
      ctx.ellipse(-4, -7, 2.5, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(5, -7.5, 3, 0.15, Math.PI - 0.15);
      ctx.stroke();

      // Nose
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(6, -9.2, 1.6, 0, Math.PI * 2);
      ctx.fill();

      // Whiskers
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(11, -8);
      ctx.lineTo(18, -9);
      ctx.moveTo(11, -6);
      ctx.lineTo(17.5, -5.5);
      ctx.stroke();

      // Glass astronaut helmet dome
      ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(2, -11, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Helmet specular highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(2, -11, 17, -Math.PI * 0.8, -Math.PI * 0.45);
      ctx.stroke();

      ctx.restore();
      ctx.globalAlpha = 1;

      // Active Shield Energy Bubble
      if (s.hasShield) {
        ctx.save();
        const pulse = 1 + Math.sin(nowSec * 6) * 0.04;
        ctx.translate(s.catX, s.catY + bob - 2);
        ctx.scale(pulse, pulse);
        const grad = ctx.createRadialGradient(0, 0, 18, 0, 0, 44);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.04)');
        grad.addColorStop(0.85, 'rgba(56, 189, 248, 0.24)');
        grad.addColorStop(1, 'rgba(125, 211, 252, 0.5)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 43, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#7DD3FC';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([8, 6]);
        ctx.rotate(nowSec * 0.9);
        ctx.beginPath();
        ctx.arc(0, 0, 43, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const nowSec = now / 1000;
      const s = simRef.current;
      const b = bonusesRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');

      if (s.state === 'PLAYING') {
        s.elapsedPlayTime += dt;
        s.timeLeft -= dt;

        // Wave progression (Bosqichlar: 1 -> 2 -> 3)
        if (b.waves) {
          const newWave = s.timeLeft <= 15 ? 3 : s.timeLeft <= 30 ? 2 : 1;
          if (newWave > s.wave) {
            s.wave = newWave;
            s.waveBannerText = newWave === 2 ? 'Tezlik oshdi! (2-bosqich)' : 'Maksimal tezlik! (3-bosqich)';
            s.waveBannerTimer = 2.3;
            spaceAudio.speedUp();
          }
        } else {
          s.wave = 1;
        }

        // Every 10 points, increase meteorite speed tier
        const expectedTier = Math.floor(s.score / 10);
        if (expectedTier > s.speedTier) {
          s.speedTier = expectedTier;
          s.waveBannerText = `Tezlik oshdi! (${s.speedTier * 10} ball)`;
          s.waveBannerTimer = 1.9;
          spaceAudio.speedUp();
        }

        if (s.waveBannerTimer > 0) s.waveBannerTimer -= dt;
        if (s.invulnTime > 0) s.invulnTime -= dt;
        if (s.hitFlash > 0) s.hitFlash -= dt;
        if (s.shakeTime > 0) s.shakeTime -= dt;
        if (s.speedBoostTime > 0) s.speedBoostTime -= dt;
        if (s.comboActiveTime > 0) s.comboActiveTime -= dt;

        // Prune combo window (2 seconds)
        s.recentStarTimes = s.recentStarTimes.filter((t) => s.elapsedPlayTime - t <= 2.0);

        // Smooth cat scale pop back to 1.0
        s.catScale += (s.catScaleTarget - s.catScale) * Math.min(1, dt * 15);
        s.catScaleTarget += (1 - s.catScaleTarget) * Math.min(1, dt * 10);

        // Cat movement
        const baseMaxSpeed = s.speedBoostTime > 0 ? 450 : 300;
        const mode = controlModeRef.current;
        const moveX =
          (s.keys.has('arrowright') || s.keys.has('d') ? 1 : 0) -
          (s.keys.has('arrowleft') || s.keys.has('a') ? 1 : 0);
        const moveY =
          (s.keys.has('arrowdown') || s.keys.has('s') ? 1 : 0) -
          (s.keys.has('arrowup') || s.keys.has('w') ? 1 : 0);

        const useMouse = mode === 'mouse' || (mode === 'auto' && s.mouseActive);
        if (useMouse) {
          const dx = s.mouseX - s.catX;
          const dy = s.mouseY - s.catY;
          const followFactor = s.speedBoostTime > 0 ? 11.5 : 7.8;
          s.catVx = dx * followFactor;
          s.catVy = dy * followFactor;
          const speed = Math.hypot(s.catVx, s.catVy);
          if (speed > baseMaxSpeed * 1.4) {
            const ratio = (baseMaxSpeed * 1.4) / speed;
            s.catVx *= ratio;
            s.catVy *= ratio;
          }
          s.catX += s.catVx * dt;
          s.catY += s.catVy * dt;
          if (Math.abs(dx) > 4) s.catFacing = dx >= 0 ? 1 : -1;
        } else {
          const len = Math.hypot(moveX, moveY) || 1;
          const targetVx = (moveX / len) * baseMaxSpeed;
          const targetVy = (moveY / len) * baseMaxSpeed;
          s.catVx += (targetVx - s.catVx) * Math.min(1, dt * 12);
          s.catVy += (targetVy - s.catVy) * Math.min(1, dt * 12);
          s.catX += s.catVx * dt;
          s.catY += s.catVy * dt;
          if (moveX !== 0) s.catFacing = moveX > 0 ? 1 : -1;
        }

        // Clamp within stage edges
        s.catX = Math.max(30, Math.min(CANVAS_W - 30, s.catX));
        s.catY = Math.max(40, Math.min(CANVAS_H - 36, s.catY));

        // Spawn Stars
        s.starSpawnTimer -= dt;
        if (s.starSpawnTimer <= 0) {
          const isGolden = Math.random() < 0.2;
          s.stars.push({
            id: s.nextId++,
            x: 36 + Math.random() * (CANVAS_W - 72),
            y: -26,
            vy: isGolden ? 145 + s.wave * 18 : 105 + s.wave * 16 + Math.random() * 40,
            radius: isGolden ? 18 : 14,
            kind: isGolden ? 'golden' : 'normal',
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() < 0.5 ? -1 : 1) * (isGolden ? 2.5 : 1.5),
            shimmer: Math.random() * 6,
          });
          s.starSpawnTimer = Math.max(0.55, 1.05 - s.wave * 0.1 + Math.random() * 0.35);
        }

        // Spawn Meteorites
        const speedFactor = 1 + s.speedTier * 0.22 + (s.wave - 1) * 0.14;
        s.meteorSpawnTimer -= dt;
        if (s.meteorSpawnTimer <= 0) {
          const radius = 19 + Math.random() * 11;
          const craters = Array.from({ length: 4 }, () => ({
            ox: (Math.random() - 0.5) * radius * 0.9,
            oy: (Math.random() - 0.5) * radius * 0.9,
            r: 3 + Math.random() * (radius * 0.22),
          }));
          s.meteors.push({
            id: s.nextId++,
            x: 36 + Math.random() * (CANVAS_W - 72),
            y: -36,
            vx: (Math.random() - 0.5) * 44,
            vy: (125 + Math.random() * 55) * speedFactor,
            radius,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 1.8),
            craters,
          });
          s.meteorSpawnTimer = Math.max(0.48, 1.25 - (s.wave - 1) * 0.2 - s.speedTier * 0.07 + Math.random() * 0.25);
        }

        // Spawn Shield Orb every 15 seconds (if enabled)
        if (b.shield) {
          s.shieldSpawnTimer -= dt;
          if (s.shieldSpawnTimer <= 0 && !s.shieldOrb && !s.hasShield) {
            s.shieldOrb = {
              x: 48 + Math.random() * (CANVAS_W - 96),
              y: -28,
              vy: 96,
              radius: 17,
              pulse: 0,
            };
            s.shieldSpawnTimer = 15;
          }
        } else {
          s.shieldOrb = null;
          s.hasShield = false;
        }

        // Update Stars & Collision
        const catHitR = 26;
        s.stars = s.stars.filter((star) => {
          star.y += star.vy * dt;
          star.angle += star.spin * dt;
          const dist = Math.hypot(star.x - s.catX, star.y - s.catY);
          if (dist < catHitR + star.radius) {
            s.starsCollected += 1;
            if (star.kind === 'golden') s.goldenCollected += 1;

            // Combo check
            let mult = 1;
            if (b.combo) {
              s.recentStarTimes.push(s.elapsedPlayTime);
              if (s.recentStarTimes.length >= 3 && s.comboActiveTime <= 0) {
                s.comboActiveTime = 5.0;
                spaceAudio.combo();
                spawnFloater(s.catX, s.catY - 46, 'x2 KOMBO!', '#38BDF8');
              }
              if (s.comboActiveTime > 0) mult = 2;
              s.currentStreak += 1;
              if (s.currentStreak > s.maxComboStreak) s.maxComboStreak = s.currentStreak;
            }

            const basePts = star.kind === 'golden' ? 3 : 1;
            const gained = basePts * mult;
            s.score += gained;

            if (star.kind === 'golden') {
              s.speedBoostTime = 2.0;
              spaceAudio.starGolden();
              spawnBurst(star.x, star.y, '#FDE047', 18, 175);
              spawnFloater(star.x, star.y - 12, `+${gained} TEZLIK!`, '#FEF08A');
            } else {
              spaceAudio.starNormal();
              spawnBurst(star.x, star.y, '#F59E0B', 11, 130);
              spawnFloater(star.x, star.y - 10, `+${gained}`, mult > 1 ? '#7DD3FC' : '#FDE047');
            }

            if (b.popScale) {
              s.catScale = 1.18;
              s.catScaleTarget = 1.0;
            }
            return false;
          }
          return star.y < CANVAS_H + 34;
        });

        // Update Shield Orb & Collision
        if (s.shieldOrb) {
          s.shieldOrb.y += s.shieldOrb.vy * dt;
          s.shieldOrb.pulse += dt * 5;
          const dist = Math.hypot(s.shieldOrb.x - s.catX, s.shieldOrb.y - s.catY);
          if (dist < catHitR + s.shieldOrb.radius) {
            s.hasShield = true;
            s.shieldOrb = null;
            spaceAudio.shieldPickup();
            spawnBurst(s.catX, s.catY, '#38BDF8', 16, 160);
            spawnFloater(s.catX, s.catY - 38, 'QALQON FAOL!', '#7DD3FC');
          } else if (s.shieldOrb.y > CANVAS_H + 34) {
            s.shieldOrb = null;
          }
        }

        // Update Meteorites & Collision
        s.meteors = s.meteors.filter((m) => {
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.angle += m.spin * dt;
          if (m.x < m.radius || m.x > CANVAS_W - m.radius) m.vx *= -1;

          const dist = Math.hypot(m.x - s.catX, m.y - s.catY);
          if (dist < catHitR + m.radius - 5) {
            if (s.hasShield) {
              s.hasShield = false;
              s.shieldsBlocked += 1;
              s.invulnTime = 0.65;
              s.shakeTime = 0.16;
              spaceAudio.shieldBlock();
              spawnBurst(m.x, m.y, '#38BDF8', 18, 170);
              spawnFloater(s.catX, s.catY - 38, 'QALQON QAYTARDI!', '#7DD3FC');
              return false;
            }
            if (s.invulnTime <= 0) {
              s.lives -= 1;
              s.invulnTime = 1.6;
              s.hitFlash = 0.35;
              s.shakeTime = 0.25;
              s.currentStreak = 0;
              s.comboActiveTime = 0;
              s.recentStarTimes = [];
              spaceAudio.hit();
              spawnBurst(m.x, m.y, '#EF4444', 18, 175);
              spawnFloater(s.catX, s.catY - 38, '-1 JON', '#FCA5A5');
              if (s.lives <= 0) {
                finishGame('GAME_OVER');
              }
              return false;
            }
          }
          return m.y < CANVAS_H + 46;
        });

        // Timer check (Victory!)
        if (s.timeLeft <= 0 && s.state === 'PLAYING') {
          s.timeLeft = 0;
          finishGame('VICTORY');
        }
      }

      // Particles & Floating Text update (always tick slightly even on end screen)
      s.particles = s.particles.filter((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        return p.life > 0;
      });
      s.floaters = s.floaters.filter((f) => {
        f.y += f.vy * dt;
        f.life -= dt;
        return f.life > 0;
      });

      // Render Frame
      if (ctx) {
        ctx.save();
        if (s.shakeTime > 0) {
          const mag = s.shakeTime * 18;
          ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
        }

        // Background
        if (bgLoadedRef.current && bgImgRef.current) {
          ctx.drawImage(bgImgRef.current, 0, 0, CANVAS_W, CANVAS_H);
        } else {
          const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
          g.addColorStop(0, '#09101E');
          g.addColorStop(1, '#12203A');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        }

        // Subtle Wave tint overlay (Bosqich atmosphere shift)
        if (s.wave === 2) {
          ctx.fillStyle = 'rgba(14, 116, 144, 0.14)';
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        } else if (s.wave === 3) {
          ctx.fillStyle = 'rgba(217, 119, 6, 0.14)';
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        }

        // Hit flash
        if (s.hitFlash > 0) {
          ctx.fillStyle = `rgba(239, 68, 68, ${s.hitFlash * 0.6})`;
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        }

        // Ambient twinkling tiny dots
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        for (let i = 0; i < 16; i++) {
          const sx = ((i * 97 + 41) % CANVAS_W);
          const sy = ((i * 73 + nowSec * (14 + (i % 4) * 8)) % CANVAS_H);
          const r = 1 + (i % 2) * 0.6;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Stars
        for (const star of s.stars) {
          ctx.save();
          ctx.translate(star.x, star.y);
          ctx.rotate(star.angle);
          if (star.kind === 'golden') {
            const hue = (nowSec * 140 + star.shimmer * 40) % 360;
            const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, star.radius * 1.9);
            aura.addColorStop(0, `hsla(${hue}, 95%, 72%, 0.55)`);
            aura.addColorStop(1, `hsla(${hue}, 95%, 60%, 0)`);
            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.arc(0, 0, star.radius * 1.9, 0, Math.PI * 2);
            ctx.fill();

            drawStarShape(ctx, 0, 0, 5, star.radius, star.radius * 0.48);
            ctx.fillStyle = '#FDE047';
            ctx.strokeStyle = `hsl(${hue}, 90%, 62%)`;
            ctx.lineWidth = 2.6;
            ctx.fill();
            ctx.stroke();
          } else {
            const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, star.radius * 1.6);
            aura.addColorStop(0, 'rgba(250, 204, 21, 0.38)');
            aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.arc(0, 0, star.radius * 1.6, 0, Math.PI * 2);
            ctx.fill();

            drawStarShape(ctx, 0, 0, 5, star.radius, star.radius * 0.48);
            ctx.fillStyle = '#FACC15';
            ctx.strokeStyle = '#B45309';
            ctx.lineWidth = 1.8;
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }

        // Shield Orb
        if (s.shieldOrb) {
          const orb = s.shieldOrb;
          const sc = 1 + Math.sin(orb.pulse) * 0.08;
          ctx.save();
          ctx.translate(orb.x, orb.y);
          ctx.scale(sc, sc);
          const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, orb.radius * 1.9);
          aura.addColorStop(0, 'rgba(56, 189, 248, 0.6)');
          aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(0, 0, orb.radius * 1.9, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#0284C7';
          ctx.strokeStyle = '#E0F2FE';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.lineTo(12, -8);
          ctx.lineTo(10, 6);
          ctx.lineTo(0, 15);
          ctx.lineTo(-10, 6);
          ctx.lineTo(-12, -8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#BAE6FD';
          ctx.beginPath();
          ctx.arc(0, 0, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Meteorites
        for (const m of s.meteors) {
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.rotate(m.angle);

          ctx.fillStyle = '#475569';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          const pts = 9;
          for (let i = 0; i < pts; i++) {
            const a = (Math.PI * 2 * i) / pts;
            const wobble = i % 2 === 0 ? 1 : 0.84;
            const px = Math.cos(a) * m.radius * wobble;
            const py = Math.sin(a) * m.radius * wobble;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Warm amber rim highlight
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, m.radius * 0.82, -Math.PI * 0.9, -Math.PI * 0.25);
          ctx.stroke();

          // Craters
          ctx.fillStyle = '#1E293B';
          for (const c of m.craters) {
            ctx.beginPath();
            ctx.arc(c.ox, c.oy, c.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Player Yellow Cat
        drawCatAstronaut(ctx, s, nowSec);

        // Particles
        for (const p of s.particles) {
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Floating Texts
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const f of s.floaters) {
          ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
          ctx.font = '700 15px "JetBrains Mono", monospace';
          ctx.fillStyle = '#0F172A';
          ctx.fillText(f.text, f.x + 1, f.y + 1);
          ctx.fillStyle = f.color;
          ctx.fillText(f.text, f.x, f.y);
        }
        ctx.globalAlpha = 1;

        // Subtle live wave alert banner inside top edge (only for ~2 seconds)
        if (s.waveBannerTimer > 0 && s.state === 'PLAYING') {
          const alpha = Math.min(1, s.waveBannerTimer * 2);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
          ctx.lineWidth = 1.5;
          const bw = 248;
          const bh = 32;
          const bx = (CANVAS_W - bw) / 2;
          const by = 14;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, 8);
          ctx.fill();
          ctx.stroke();
          ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = '#FEF3C7';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(s.waveBannerText, CANVAS_W / 2, by + bh / 2);
          ctx.restore();
        }

        ctx.restore();
      }

      // Throttled HUD React sync (~12fps)
      s.hudSyncAccum += dt;
      if (s.hudSyncAccum >= 0.08) {
        s.hudSyncAccum = 0;
        syncHud();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [finishGame, spawnBurst, spawnFloater, syncHud]);

  const toggleBonus = (key: keyof BonusSettings) => {
    setBonuses((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Unobtrusive Top HUD Bar (Tabular Numerals, No Pill Clutter) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 px-4 py-3 rounded-xl bg-[#131C30] border border-slate-700/60">
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-medium text-slate-400">Ball</span>
          <div className="flex items-center gap-1.5 font-mono text-lg font-semibold text-amber-300 tabular-nums">
            <Star className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
            <span>{hud.score}</span>
            {hud.comboActiveTime > 0 && (
              <span className="text-xs font-semibold text-sky-300 ml-1">x2</span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-medium text-slate-400">Vaqt</span>
          <div
            className={`flex items-center gap-1.5 font-mono text-lg font-semibold tabular-nums ${
              hud.timeLeft <= 10 && hud.state === 'PLAYING' ? 'text-red-400' : 'text-slate-100'
            }`}
          >
            <Timer className="w-4 h-4 text-slate-400 shrink-0" />
            <span>{Math.ceil(hud.timeLeft)}s</span>
          </div>
        </div>

        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-medium text-slate-400">Jon (HP)</span>
          <div className="flex items-center gap-1.5 font-mono text-lg font-semibold text-slate-100 tabular-nums">
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                className={`w-4 h-4 transition-opacity ${
                  i < hud.lives ? 'text-rose-400 fill-rose-500' : 'text-slate-600'
                }`}
              />
            ))}
            <span className="text-xs text-slate-400 ml-0.5">{hud.lives}/3</span>
          </div>
        </div>

        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-medium text-slate-400">Bosqich · Tezlik</span>
          <div className="flex items-center gap-1.5 font-mono text-base font-semibold text-sky-300 tabular-nums">
            <span>{hud.wave}-bosqich</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-200">{hud.speedMult.toFixed(1)}x</span>
          </div>
        </div>

        <div className="flex flex-col gap-0.5 col-span-2 sm:col-span-1">
          <span className="text-[11px] font-medium text-slate-400">Rekord</span>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-mono text-lg font-semibold text-emerald-300 tabular-nums">
              <Trophy className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{hud.highScore}</span>
            </div>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700/70 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Main 4:3 Scratch Stage Canvas */}
      <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden border border-slate-700/70 bg-[#09101E] shadow-2xl shadow-black/40 select-none">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerMove={(e) => {
            if (hud.state === 'PLAYING' && controlMode !== 'keyboard') {
              updatePointerPos(e.clientX, e.clientY);
            }
          }}
          onPointerDown={(e) => {
            if (hud.state === 'PLAYING' && controlMode !== 'keyboard') {
              updatePointerPos(e.clientX, e.clientY);
            }
          }}
          className="w-full h-full block touch-none cursor-crosshair"
        />

        {/* Active compact status strip (only while playing with active powerup) */}
        {hud.state === 'PLAYING' && (hud.hasShield || hud.speedBoostTime > 0 || hud.comboActiveTime > 0) && (
          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-lg bg-[#0B1220]/85 border border-slate-600/50 text-xs font-medium text-slate-100">
            {hud.hasShield && (
              <span className="flex items-center gap-1.5 text-sky-300">
                <Shield className="w-3.5 h-3.5" /> Qalqon tayyor
              </span>
            )}
            {hud.speedBoostTime > 0 && (
              <span className="flex items-center gap-1.5 text-amber-300 tabular-nums">
                <Zap className="w-3.5 h-3.5" /> Tezlik {hud.speedBoostTime.toFixed(1)}s
              </span>
            )}
            {hud.comboActiveTime > 0 && (
              <span className="flex items-center gap-1.5 text-emerald-300 tabular-nums">
                <Star className="w-3.5 h-3.5" /> x2 Kombo {hud.comboActiveTime.toFixed(1)}s
              </span>
            )}
          </div>
        )}

        {/* Pause / Restart mini buttons while playing */}
        {(hud.state === 'PLAYING' || hud.state === 'PAUSED') && (
          <div className="absolute top-3 right-3 flex items-center gap-2">
            <button
              type="button"
              onClick={togglePause}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1220]/85 hover:bg-[#131C30] border border-slate-600/60 text-xs font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              {hud.state === 'PAUSED' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              {hud.state === 'PAUSED' ? 'Davom etish' : 'Pauza'}
            </button>
          </div>
        )}

        {/* Title Screen Overlay */}
        {hud.state === 'TITLE_MENU' && (
          <div className="absolute inset-0 bg-gradient-to-t from-[#09101E]/95 via-[#09101E]/78 to-[#09101E]/65 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-24 h-24 rounded-2xl overflow-hidden border border-amber-400/50 shadow-xl shadow-amber-500/15 mb-4 bg-[#131C30]">
              <img
                src={CAT_SPRITE_SRC}
                alt="Skafandrli sariq mushuk"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight max-w-md" style={{ textWrap: 'balance' }}>
              Kosmosda sariq mushuk: Yulduz ovchisi
            </h2>
            <p className="text-sm text-slate-300 mt-2 max-w-md leading-relaxed">
              45 soniyada yulduzlarni yig‘ing, meteoritlardan qoching va yangi rekord o‘rnating.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-slate-400 mt-3">
              <span>Sariq yulduz: +1</span>
              <span aria-hidden="true">·</span>
              <span>Oltin yulduz: +3 va tezlik</span>
              <span aria-hidden="true">·</span>
              <span>3 ta jon</span>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition-transform active:scale-95 cursor-pointer shadow-lg shadow-amber-500/20"
            >
              <Flag className="w-4 h-4 fill-emerald-700 text-emerald-700" />
              O‘yinni boshlash
            </button>
          </div>
        )}

        {/* Paused Overlay */}
        {hud.state === 'PAUSED' && (
          <div className="absolute inset-0 bg-[#09101E]/75 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-display text-2xl font-bold text-white">O‘yin to‘xtatildi</h3>
            <p className="text-sm text-slate-300 mt-1">Davom etish uchun tugmani yoki bo‘sh joy (Space) tugmasini bosing.</p>
            <div className="flex items-center gap-3 mt-5">
              <button
                type="button"
                onClick={togglePause}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm cursor-pointer"
              >
                <Play className="w-4 h-4" /> Davom etish
              </button>
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-medium text-sm cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Qayta boshlash
              </button>
            </div>
          </div>
        )}

        {/* Victory / Game Over Overlay */}
        {(hud.state === 'VICTORY' || hud.state === 'GAME_OVER') && (
          <div className="absolute inset-0 bg-[#09101E]/90 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center">
            <p className={`text-xs font-semibold ${hud.state === 'VICTORY' ? 'text-emerald-300' : 'text-rose-300'}`}>
              {hud.state === 'VICTORY' ? '45 soniya yakunlandi' : 'Jonlar tugadi'}
            </p>
            <h3 className="font-display text-3xl font-bold text-white mt-1">
              {hud.state === 'VICTORY' ? 'G‘alaba!' : 'Yutqazdingiz'}
            </h3>
            {hud.isNewRecord && (
              <p className="text-xs font-semibold text-amber-300 mt-1">Yangi rekord o‘rnatildi!</p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 w-full max-w-md border-y border-slate-700/70 py-4">
              <div>
                <div className="text-[11px] text-slate-400">Ball</div>
                <div className="font-mono text-xl font-bold text-amber-300 tabular-nums">{hud.score}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Rekord</div>
                <div className="font-mono text-xl font-bold text-emerald-300 tabular-nums">{hud.highScore}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Yulduzlar</div>
                <div className="font-mono text-xl font-bold text-slate-100 tabular-nums">{hud.starsCollected}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Eng ko‘p seriya</div>
                <div className="font-mono text-xl font-bold text-sky-300 tabular-nums">{hud.maxComboStreak}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={startGame}
              className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition-transform active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Qayta boshlash
            </button>
          </div>
        )}
      </div>

      {/* Controls Mode & 4 Bonus Upgrades Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-4 py-3.5 rounded-xl bg-[#131C30] border border-slate-700/60">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-400 mr-1">Boshqaruv:</span>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B1220] border border-slate-700/60">
            {[
              { id: 'auto' as const, label: 'Avto', icon: null },
              { id: 'mouse' as const, label: 'Sichqoncha', icon: MousePointer2 },
              { id: 'keyboard' as const, label: 'Strelkalar', icon: ArrowLeftRight },
            ].map((opt) => {
              const active = controlMode === opt.id;
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setControlMode(opt.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    active ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5" />}
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-400 mr-1">Qo‘shimchalar:</span>
          {[
            { key: 'combo' as const, label: 'Kombo x2' },
            { key: 'shield' as const, label: 'Qalqon (15s)' },
            { key: 'waves' as const, label: 'Bosqich to‘lqini' },
            { key: 'popScale' as const, label: '110% effekt' },
          ].map((item) => {
            const on = bonuses[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleBonus(item.key)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  on
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                    : 'bg-[#0B1220] border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}: {on ? 'Yoqilgan' : 'O‘chiq'}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
