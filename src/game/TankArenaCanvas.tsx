import React, { useEffect, useRef } from 'react';
import {
  getWaveForScore,
  pickQuestionAndDecoys,
  WAVE_META,
} from '../data/sundaneseScript';
import {
  AksaraItem,
  FlashcardData,
  GameStatus,
  HudSnapshot,
  RoundResult,
  WaveNumber,
} from '../types/game';
import { soundEngine } from '../utils/audio';

export const WORLD_WIDTH = 1120;
export const WORLD_HEIGHT = 680;
const TARGET_SCORE = 100;
const MAX_LIVES = 3;

interface Obstacle {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'gapura' | 'boulder' | 'wall';
}

const ARENA_OBSTACLES: Obstacle[] = [
  // Left Gapura Gate Pillars (gap between them lets tanks/shots thread the gate)
  { id: 'gapura-l-top', x: 245, y: 150, w: 54, h: 96, kind: 'gapura' },
  { id: 'gapura-l-bot', x: 245, y: 434, w: 54, h: 96, kind: 'gapura' },
  // Center Volcanic Stone Cover
  { id: 'boulder-top', x: 515, y: 165, w: 92, h: 58, kind: 'boulder' },
  { id: 'boulder-bot', x: 515, y: 457, w: 92, h: 58, kind: 'boulder' },
  // Right Benteng Stone Cover near Bridge
  { id: 'wall-r-top', x: 830, y: 148, w: 58, h: 96, kind: 'wall' },
  { id: 'wall-r-bot', x: 830, y: 436, w: 58, h: 96, kind: 'wall' },
];

interface PlayerTank {
  x: number;
  y: number;
  radius: number;
  bodyAngle: number;
  turretAngle: number;
  speed: number;
  fireCooldown: number;
  recoil: number;
  invulnTimer: number;
  hitFlashTimer: number;
}

interface EnemyTank {
  id: number;
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  bodyAngle: number;
  turretAngle: number;
  speed: number;
  aksara: AksaraItem;
  isTarget: boolean;
  isMiniBoss: boolean;
  fireTimer: number;
  telegraphTimer: number;
  hitFlashTimer: number;
  wanderTimer: number;
}

interface Bullet {
  active: boolean;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface TrackMark {
  x: number;
  y: number;
  angle: number;
  alpha: number;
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

interface TankArenaCanvasProps {
  gameStatus: GameStatus;
  roundSeed: number;
  touchMoveVectorRef: React.MutableRefObject<{ x: number; y: number }>;
  touchFireHeldRef: React.MutableRefObject<boolean>;
  touchFireTriggerRef: React.MutableRefObject<boolean>;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onFlashcard: (data: FlashcardData) => void;
  onRoundEnd: (result: RoundResult) => void;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function circleRectCollide(
  cx: number,
  cy: number,
  cr: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
): { hit: boolean; nx: number; ny: number; overlap: number } {
  const closestX = clamp(cx, rx, rx + rw);
  const closestY = clamp(cy, ry, ry + rh);
  const dx = cx - closestX;
  const dy = cy - closestY;
  const distSq = dx * dx + dy * dy;
  if (distSq >= cr * cr) {
    return { hit: false, nx: 0, ny: 0, overlap: 0 };
  }
  const dist = Math.sqrt(distSq);
  if (dist > 0.0001) {
    return { hit: true, nx: dx / dist, ny: dy / dist, overlap: cr - dist };
  }
  // Center is inside rect — push along shallowest axis
  const left = cx - rx;
  const right = rx + rw - cx;
  const top = cy - ry;
  const bottom = ry + rh - cy;
  const minSide = Math.min(left, right, top, bottom);
  if (minSide === left) return { hit: true, nx: -1, ny: 0, overlap: cr + left };
  if (minSide === right) return { hit: true, nx: 1, ny: 0, overlap: cr + right };
  if (minSide === top) return { hit: true, nx: 0, ny: -1, overlap: cr + top };
  return { hit: true, nx: 0, ny: 1, overlap: cr + bottom };
}

function resolveEntityObstacles(entity: { x: number; y: number; radius: number }): void {
  entity.x = clamp(entity.x, entity.radius + 26, WORLD_WIDTH - entity.radius - 26);
  entity.y = clamp(entity.y, entity.radius + 26, WORLD_HEIGHT - entity.radius - 26);

  for (const obs of ARENA_OBSTACLES) {
    const res = circleRectCollide(
      entity.x,
      entity.y,
      entity.radius,
      obs.x,
      obs.y,
      obs.w,
      obs.h,
    );
    if (res.hit) {
      entity.x += res.nx * res.overlap;
      entity.y += res.ny * res.overlap;
    }
  }
}

function isPointBlocked(x: number, y: number, radius: number): boolean {
  if (
    x < radius + 28 ||
    x > WORLD_WIDTH - radius - 28 ||
    y < radius + 28 ||
    y > WORLD_HEIGHT - radius - 28
  ) {
    return true;
  }
  for (const obs of ARENA_OBSTACLES) {
    if (circleRectCollide(x, y, radius, obs.x, obs.y, obs.w, obs.h).hit) {
      return true;
    }
  }
  return false;
}

export const TankArenaCanvas: React.FC<TankArenaCanvasProps> = ({
  gameStatus,
  roundSeed,
  touchMoveVectorRef,
  touchFireHeldRef,
  touchFireTriggerRef,
  onHudUpdate,
  onFlashcard,
  onRoundEnd,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const statusRef = useRef<GameStatus>(gameStatus);
  statusRef.current = gameStatus;

  const callbacksRef = useRef({ onHudUpdate, onFlashcard, onRoundEnd });
  callbacksRef.current = { onHudUpdate, onFlashcard, onRoundEnd };

  // Mutable simulation state isolated from React renders
  const simRef = useRef<{
    score: number;
    lives: number;
    wave: WaveNumber;
    correctShots: number;
    totalShots: number;
    elapsedSeconds: number;
    recentTargetIds: string[];
    currentTarget: AksaraItem | null;
    isMiniBossActive: boolean;
    statusBanner: string | null;
    bannerTimer: number;
    hitstopTimer: number;
    shakeTimer: number;
    shakeIntensity: number;
    trackTimer: number;
    ambientTime: number;
    nextEnemyId: number;
    player: PlayerTank;
    enemies: EnemyTank[];
    bullets: Bullet[];
    particles: Particle[];
    tracks: TrackMark[];
    floatingTexts: FloatingText[];
    heldKeys: Set<string>;
    justPressedShoot: boolean;
    mouseX: number;
    mouseY: number;
    hasPointerMoved: boolean;
    aimMode: 'forward' | 'mouse' | 'touchSpot';
    roundEnded: boolean;
  }>({
    score: 0,
    lives: MAX_LIVES,
    wave: 1,
    correctShots: 0,
    totalShots: 0,
    elapsedSeconds: 0,
    recentTargetIds: [],
    currentTarget: null,
    isMiniBossActive: false,
    statusBanner: null,
    bannerTimer: 0,
    hitstopTimer: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    trackTimer: 0,
    ambientTime: 0,
    nextEnemyId: 1,
    player: {
      x: 130,
      y: WORLD_HEIGHT / 2,
      radius: 22,
      bodyAngle: 0,
      turretAngle: 0,
      speed: 215,
      fireCooldown: 0,
      recoil: 0,
      invulnTimer: 0,
      hitFlashTimer: 0,
    },
    enemies: [],
    bullets: Array.from({ length: 48 }, () => ({
      active: false,
      fromPlayer: true,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 6,
      life: 0,
    })),
    particles: Array.from({ length: 140 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 3,
      color: '#E5A93C',
      life: 0,
      maxLife: 0.4,
    })),
    tracks: [],
    floatingTexts: [],
    heldKeys: new Set<string>(),
    justPressedShoot: false,
    mouseX: WORLD_WIDTH * 0.65,
    mouseY: WORLD_HEIGHT / 2,
    hasPointerMoved: false,
    aimMode: 'forward',
    roundEnded: false,
  });

  const emitHud = () => {
    const sim = simRef.current;
    if (!sim.currentTarget) return;
    callbacksRef.current.onHudUpdate({
      score: sim.score,
      targetScore: TARGET_SCORE,
      lives: sim.lives,
      maxLives: MAX_LIVES,
      wave: sim.wave,
      waveTitle: WAVE_META[sim.wave].title,
      currentTarget: sim.currentTarget,
      isMiniBossActive: sim.isMiniBossActive,
      correctShots: sim.correctShots,
      totalShots: sim.totalShots,
      elapsedSeconds: sim.elapsedSeconds,
      statusBanner: sim.statusBanner,
    });
  };

  const spawnBurst = (
    x: number,
    y: number,
    colors: string[],
    count: number,
    speedMax: number,
  ) => {
    const sim = simRef.current;
    let spawned = 0;
    for (const p of sim.particles) {
      if (!p.active) {
        const angle = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * speedMax;
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = Math.cos(angle) * spd;
        p.vy = Math.sin(angle) * spd;
        p.radius = 2.5 + Math.random() * 4.5;
        p.color = colors[Math.floor(Math.random() * colors.length)];
        p.maxLife = 0.28 + Math.random() * 0.34;
        p.life = p.maxLife;
        spawned++;
        if (spawned >= count) break;
      }
    }
  };

  const spawnBullet = (
    fromPlayer: boolean,
    x: number,
    y: number,
    angle: number,
    speed: number,
    radius: number,
  ) => {
    const sim = simRef.current;
    for (const b of sim.bullets) {
      if (!b.active) {
        b.active = true;
        b.fromPlayer = fromPlayer;
        b.x = x;
        b.y = y;
        b.vx = Math.cos(angle) * speed;
        b.vy = Math.sin(angle) * speed;
        b.radius = radius;
        b.life = 2.6;
        return;
      }
    }
  };

  const spawnEnemyGroup = (wave: WaveNumber, score: number) => {
    const sim = simRef.current;
    const decoyCount = wave === 1 ? 2 : 3;
    const { target, decoys } = pickQuestionAndDecoys(
      wave,
      decoyCount,
      sim.recentTargetIds,
    );

    sim.currentTarget = target;
    sim.recentTargetIds = [...sim.recentTargetIds.slice(-4), target.id];

    // In Wave 3 (70+ pts), spawn Mini-Boss Tank Panglima (+20 poin)
    const shouldSpawnMiniBoss =
      wave === 3 && (score === 70 || score === 80 || Math.random() < 0.55);
    sim.isMiniBossActive = shouldSpawnMiniBoss;

    const allSpecs: { item: AksaraItem; isTarget: boolean; isMiniBoss: boolean }[] = [
      { item: target, isTarget: true, isMiniBoss: shouldSpawnMiniBoss },
      ...decoys.map((d) => ({ item: d, isTarget: false, isMiniBoss: false })),
    ].sort(() => Math.random() - 0.5);

    // Safe candidate spawn zones away from the player
    const spawnCandidates = [
      { x: 420, y: 110 },
      { x: 690, y: 110 },
      { x: 980, y: 130 },
      { x: 980, y: 340 },
      { x: 980, y: 550 },
      { x: 690, y: 570 },
      { x: 420, y: 570 },
      { x: 685, y: 340 },
      { x: 420, y: 340 },
    ].sort(() => Math.random() - 0.5);

    const chosenPositions: { x: number; y: number }[] = [];
    for (const cand of spawnCandidates) {
      if (chosenPositions.length >= allSpecs.length) break;
      const distPlayer = Math.hypot(cand.x - sim.player.x, cand.y - sim.player.y);
      if (distPlayer < 210) continue;
      if (isPointBlocked(cand.x, cand.y, 32)) continue;
      const tooCloseToOther = chosenPositions.some(
        (p) => Math.hypot(p.x - cand.x, p.y - cand.y) < 120,
      );
      if (tooCloseToOther) continue;
      chosenPositions.push(cand);
    }

    // Fallback positions if player stands right in the middle
    while (chosenPositions.length < allSpecs.length) {
      const rx = 380 + Math.random() * 620;
      const ry = 90 + Math.random() * (WORLD_HEIGHT - 180);
      if (!isPointBlocked(rx, ry, 32)) {
        chosenPositions.push({ x: rx, y: ry });
      }
    }

    const baseSpeed = wave === 1 ? 50 : wave === 2 ? 75 : 92;
    const baseFireInterval = wave === 1 ? 4.4 : wave === 2 ? 3.3 : 2.7;

    sim.enemies = allSpecs.map((spec, idx) => {
      const pos = chosenPositions[idx];
      const angle = Math.random() * Math.PI * 2;
      const spd = spec.isMiniBoss ? baseSpeed * 1.12 : baseSpeed + Math.random() * 14;
      return {
        id: sim.nextEnemyId++,
        x: pos.x,
        y: pos.y,
        radius: spec.isMiniBoss ? 29 : 23,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        bodyAngle: angle,
        turretAngle: Math.atan2(sim.player.y - pos.y, sim.player.x - pos.x),
        speed: spd,
        aksara: spec.item,
        isTarget: spec.isTarget,
        isMiniBoss: spec.isMiniBoss,
        fireTimer: 1.4 + Math.random() * baseFireInterval,
        telegraphTimer: 0,
        hitFlashTimer: 0,
        wanderTimer: 1.2 + Math.random() * 2.0,
      };
    });
  };

  // Reset round whenever roundSeed changes
  useEffect(() => {
    const sim = simRef.current;
    sim.score = 0;
    sim.lives = MAX_LIVES;
    sim.wave = 1;
    sim.correctShots = 0;
    sim.totalShots = 0;
    sim.elapsedSeconds = 0;
    sim.recentTargetIds = [];
    sim.statusBanner = 'Gelombang 1 · Vokal Swara & Dasar';
    sim.bannerTimer = 2.4;
    sim.hitstopTimer = 0;
    sim.shakeTimer = 0;
    sim.roundEnded = false;
    sim.aimMode = 'forward';
    sim.hasPointerMoved = false;
    touchMoveVectorRef.current = { x: 0, y: 0 };
    touchFireHeldRef.current = false;
    touchFireTriggerRef.current = false;
    sim.tracks = [];
    sim.floatingTexts = [];
    for (const b of sim.bullets) b.active = false;
    for (const p of sim.particles) p.active = false;

    sim.player = {
      x: 120,
      y: WORLD_HEIGHT / 2,
      radius: 22,
      bodyAngle: 0,
      turretAngle: 0,
      speed: 215,
      fireCooldown: 0,
      recoil: 0,
      invulnTimer: 1.0,
      hitFlashTimer: 0,
    };

    spawnEnemyGroup(1, 0);
    emitHud();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundSeed]);

  // Input & Main 60fps Loop
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (statusRef.current !== 'PLAYING') return;
      const key = e.key.toLowerCase();
      if (
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(
          key,
        )
      ) {
        e.preventDefault();
      }
      if (key === ' ') {
        if (!e.repeat) {
          simRef.current.justPressedShoot = true;
        }
        return;
      }
      simRef.current.heldKeys.add(key);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      simRef.current.heldKeys.delete(e.key.toLowerCase());
    };

    const handleBlur = () => {
      simRef.current.heldKeys.clear();
      simRef.current.justPressedShoot = false;
      touchMoveVectorRef.current = { x: 0, y: 0 };
      touchFireHeldRef.current = false;
      touchFireTriggerRef.current = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccumulator = 0;

    const triggerPlayerDamage = (reasonText: string) => {
      const sim = simRef.current;
      if (sim.player.invulnTimer > 0 || sim.roundEnded) return;
      sim.lives = Math.max(0, sim.lives - 1);
      sim.player.invulnTimer = 2.0;
      sim.player.hitFlashTimer = 0.25;
      sim.hitstopTimer = 0.055;
      sim.shakeTimer = 0.26;
      sim.shakeIntensity = 9;
      soundEngine.playDamage();
      spawnBurst(
        sim.player.x,
        sim.player.y,
        ['#EF4444', '#F59E0B', '#FCA5A5'],
        16,
        160,
      );
      sim.floatingTexts.push({
        x: sim.player.x,
        y: sim.player.y - 30,
        vy: -36,
        text: reasonText,
        color: '#FCA5A5',
        life: 1.1,
        maxLife: 1.1,
      });

      if (sim.lives <= 0) {
        sim.roundEnded = true;
        const acc =
          sim.totalShots > 0
            ? Math.round((sim.correctShots / sim.totalShots) * 100)
            : 0;
        emitHud();
        callbacksRef.current.onRoundEnd({
          score: sim.score,
          livesRemaining: 0,
          accuracyPct: acc,
          elapsedSeconds: Math.round(sim.elapsedSeconds),
          status: 'Gagal',
          correctShots: sim.correctShots,
          totalShots: sim.totalShots,
        });
      } else {
        emitHud();
      }
    };

    const stepSimulation = (dt: number) => {
      const sim = simRef.current;
      sim.ambientTime += dt;

      if (statusRef.current === 'TITLE_MENU') {
        for (const enemy of sim.enemies) {
          const prevX = enemy.x;
          const prevY = enemy.y;
          enemy.x += enemy.vx * 0.55 * dt;
          enemy.y += enemy.vy * 0.55 * dt;
          resolveEntityObstacles(enemy);
          const moved = Math.hypot(enemy.x - prevX, enemy.y - prevY);
          if (moved < enemy.speed * 0.55 * dt * 0.45 || enemy.wanderTimer <= 0) {
            const newAngle = enemy.bodyAngle + Math.PI * (0.65 + Math.random() * 0.7);
            enemy.vx = Math.cos(newAngle) * enemy.speed;
            enemy.vy = Math.sin(newAngle) * enemy.speed;
            enemy.bodyAngle = newAngle;
            enemy.turretAngle = newAngle;
            enemy.wanderTimer = 2.0 + Math.random() * 2.0;
          } else {
            enemy.wanderTimer -= dt;
            enemy.bodyAngle = Math.atan2(enemy.vy, enemy.vx);
            enemy.turretAngle = enemy.bodyAngle;
          }
        }
        return;
      }

      if (statusRef.current !== 'PLAYING' || sim.roundEnded) {
        return;
      }

      sim.elapsedSeconds += dt;
      hudSyncAccumulator += dt;
      if (hudSyncAccumulator >= 0.5) {
        hudSyncAccumulator = 0;
        emitHud();
      }

      if (sim.bannerTimer > 0) {
        sim.bannerTimer -= dt;
        if (sim.bannerTimer <= 0) {
          sim.statusBanner = null;
          emitHud();
        }
      }

      if (sim.shakeTimer > 0) {
        sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);
      }

      // Hitstop freeze frames on heavy impact (30-80ms)
      if (sim.hitstopTimer > 0) {
        sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
        return;
      }

      // Player Movement
      let moveX = touchMoveVectorRef.current.x;
      let moveY = touchMoveVectorRef.current.y;
      if (sim.heldKeys.has('w') || sim.heldKeys.has('arrowup')) moveY -= 1;
      if (sim.heldKeys.has('s') || sim.heldKeys.has('arrowdown')) moveY += 1;
      if (sim.heldKeys.has('a') || sim.heldKeys.has('arrowleft')) moveX -= 1;
      if (sim.heldKeys.has('d') || sim.heldKeys.has('arrowright')) moveX += 1;

      const moveLen = Math.hypot(moveX, moveY);
      if (moveLen > 0.01) {
        const speedFactor = Math.min(1, moveLen);
        const nx = moveX / moveLen;
        const ny = moveY / moveLen;
        sim.player.x += nx * sim.player.speed * speedFactor * dt;
        sim.player.y += ny * sim.player.speed * speedFactor * dt;
        sim.player.bodyAngle = Math.atan2(ny, nx);
        if (sim.aimMode === 'forward') {
          sim.player.turretAngle = sim.player.bodyAngle;
        }
        resolveEntityObstacles(sim.player);

        sim.trackTimer += dt;
        if (sim.trackTimer >= 0.08) {
          sim.trackTimer = 0;
          sim.tracks.push({
            x: sim.player.x,
            y: sim.player.y,
            angle: sim.player.bodyAngle,
            alpha: 0.34,
          });
          if (sim.tracks.length > 75) sim.tracks.shift();
        }
      }

      if (sim.aimMode === 'mouse') {
        sim.player.turretAngle = Math.atan2(
          sim.mouseY - sim.player.y,
          sim.mouseX - sim.player.x,
        );
      }

      if (sim.player.fireCooldown > 0) sim.player.fireCooldown -= dt;
      if (sim.player.recoil > 0) sim.player.recoil = Math.max(0, sim.player.recoil - dt * 28);
      if (sim.player.invulnTimer > 0) sim.player.invulnTimer = Math.max(0, sim.player.invulnTimer - dt);
      if (sim.player.hitFlashTimer > 0) sim.player.hitFlashTimer = Math.max(0, sim.player.hitFlashTimer - dt);

      // Firing (supports keyboard Space, mouse click, canvas tap-to-aim, and touch Fire button hold)
      const usingVirtualFire = touchFireTriggerRef.current || touchFireHeldRef.current;
      if (usingVirtualFire && sim.aimMode !== 'mouse') {
        sim.aimMode = 'forward';
        sim.player.turretAngle = sim.player.bodyAngle;
      }

      const wantsShoot =
        sim.justPressedShoot || touchFireTriggerRef.current || touchFireHeldRef.current;
      sim.justPressedShoot = false;
      touchFireTriggerRef.current = false;

      if (wantsShoot && sim.player.fireCooldown <= 0) {
        sim.player.fireCooldown = 0.28;
        sim.player.recoil = 6;
        const barrelLen = 28;
        const bx = sim.player.x + Math.cos(sim.player.turretAngle) * barrelLen;
        const by = sim.player.y + Math.sin(sim.player.turretAngle) * barrelLen;
        spawnBullet(true, bx, by, sim.player.turretAngle, 520, 6.5);
        spawnBurst(bx, by, ['#FDE68A', '#E5A93C'], 5, 85);
        soundEngine.playShoot();
      }

      // Enemy Tanks Update
      for (const enemy of sim.enemies) {
        if (enemy.hitFlashTimer > 0) {
          enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
        }

        // Telegraph & Firing state
        if (enemy.telegraphTimer > 0) {
          enemy.telegraphTimer -= dt;
          enemy.turretAngle = Math.atan2(
            sim.player.y - enemy.y,
            sim.player.x - enemy.x,
          );
          if (enemy.telegraphTimer <= 0) {
            const barrelLen = enemy.radius + 8;
            const bx = enemy.x + Math.cos(enemy.turretAngle) * barrelLen;
            const by = enemy.y + Math.sin(enemy.turretAngle) * barrelLen;
            const bulletSpd = sim.wave === 1 ? 225 : sim.wave === 2 ? 255 : 285;
            spawnBullet(false, bx, by, enemy.turretAngle, bulletSpd, 6);
            soundEngine.playEnemyShoot();
            const baseFire = sim.wave === 1 ? 4.4 : sim.wave === 2 ? 3.3 : 2.7;
            enemy.fireTimer = baseFire + Math.random() * 1.4;
          }
        } else {
          // Move enemy tank
          const prevX = enemy.x;
          const prevY = enemy.y;
          enemy.x += enemy.vx * dt;
          enemy.y += enemy.vy * dt;
          resolveEntityObstacles(enemy);

          // Bounce cleanly if blocked by walls or obstacles
          const moved = Math.hypot(enemy.x - prevX, enemy.y - prevY);
          if (moved < enemy.speed * dt * 0.45 || enemy.wanderTimer <= 0) {
            const newAngle =
              moved < enemy.speed * dt * 0.45
                ? enemy.bodyAngle + Math.PI * (0.65 + Math.random() * 0.7)
                : enemy.bodyAngle + (Math.random() - 0.5) * 1.8;
            enemy.vx = Math.cos(newAngle) * enemy.speed;
            enemy.vy = Math.sin(newAngle) * enemy.speed;
            enemy.bodyAngle = newAngle;
            enemy.wanderTimer = 1.4 + Math.random() * 2.2;
          } else {
            enemy.wanderTimer -= dt;
            enemy.bodyAngle = Math.atan2(enemy.vy, enemy.vx);
          }

          enemy.turretAngle = Math.atan2(
            sim.player.y - enemy.y,
            sim.player.x - enemy.x,
          );

          enemy.fireTimer -= dt;
          if (enemy.fireTimer <= 0) {
            const distToPlayer = Math.hypot(
              sim.player.x - enemy.x,
              sim.player.y - enemy.y,
            );
            if (distToPlayer < 620) {
              enemy.telegraphTimer =
                sim.wave === 1 ? 0.95 : sim.wave === 2 ? 0.85 : 0.75;
            } else {
              enemy.fireTimer = 1.2;
            }
          }
        }

        // Gentle contact separation between player and enemy tanks
        const dx = sim.player.x - enemy.x;
        const dy = sim.player.y - enemy.y;
        const dist = Math.hypot(dx, dy);
        const minDist = sim.player.radius + enemy.radius;
        if (dist < minDist && dist > 0.01) {
          const push = minDist - dist;
          sim.player.x += (dx / dist) * push * 0.6;
          sim.player.y += (dy / dist) * push * 0.6;
          enemy.x -= (dx / dist) * push * 0.4;
          enemy.y -= (dy / dist) * push * 0.4;
          resolveEntityObstacles(sim.player);
          resolveEntityObstacles(enemy);
        }
      }

      // Enemy-enemy soft separation
      for (let i = 0; i < sim.enemies.length; i++) {
        for (let j = i + 1; j < sim.enemies.length; j++) {
          const a = sim.enemies[i];
          const b = sim.enemies[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          const md = a.radius + b.radius + 14;
          if (d < md && d > 0.01) {
            const push = (md - d) * 0.5;
            a.x -= (dx / d) * push;
            a.y -= (dy / d) * push;
            b.x += (dx / d) * push;
            b.y += (dy / d) * push;
          }
        }
      }

      // Update Bullets
      for (const b of sim.bullets) {
        if (!b.active) continue;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;

        if (b.life <= 0) {
          b.active = false;
          continue;
        }

        // Arena wall collision
        if (
          b.x < 24 ||
          b.x > WORLD_WIDTH - 24 ||
          b.y < 24 ||
          b.y > WORLD_HEIGHT - 24
        ) {
          b.active = false;
          spawnBurst(b.x, b.y, ['#A8A29E', '#E7E5E4'], 5, 70);
          continue;
        }

        // Stone Obstacle Cover Collision
        let hitObs = false;
        for (const obs of ARENA_OBSTACLES) {
          if (circleRectCollide(b.x, b.y, b.radius, obs.x, obs.y, obs.w, obs.h).hit) {
            b.active = false;
            hitObs = true;
            spawnBurst(b.x, b.y, ['#D6D3D1', '#A8A29E', '#FDE68A'], 6, 95);
            break;
          }
        }
        if (hitObs) continue;

        if (b.fromPlayer) {
          // Check collision with enemy tanks
          for (const enemy of sim.enemies) {
            const dist = Math.hypot(b.x - enemy.x, b.y - enemy.y);
            if (dist <= b.radius + enemy.radius + 4) {
              b.active = false;
              sim.totalShots += 1;

              if (enemy.isTarget) {
                sim.correctShots += 1;
                const pts = enemy.isMiniBoss ? 20 : 10;
                const prevWave = sim.wave;
                sim.score = Math.min(TARGET_SCORE, sim.score + pts);
                const nextWave = getWaveForScore(sim.score);

                sim.hitstopTimer = enemy.isMiniBoss ? 0.075 : 0.05;
                sim.shakeTimer = enemy.isMiniBoss ? 0.28 : 0.16;
                sim.shakeIntensity = enemy.isMiniBoss ? 10 : 6;

                spawnBurst(
                  enemy.x,
                  enemy.y,
                  ['#E5A93C', '#34D399', '#FEF08A', '#F97316'],
                  enemy.isMiniBoss ? 28 : 18,
                  210,
                );
                sim.floatingTexts.push({
                  x: enemy.x,
                  y: enemy.y - 28,
                  vy: -42,
                  text: `+${pts} Poin!`,
                  color: '#34D399',
                  life: 1.0,
                  maxLife: 1.0,
                });

                soundEngine.playCorrectHit(enemy.isMiniBoss);
                callbacksRef.current.onFlashcard({
                  item: enemy.aksara,
                  pointsEarned: pts,
                  wasMiniBoss: enemy.isMiniBoss,
                });

                if (sim.score >= TARGET_SCORE) {
                  sim.roundEnded = true;
                  sim.enemies = [];
                  soundEngine.playVictory();
                  const acc = Math.round(
                    (sim.correctShots / Math.max(1, sim.totalShots)) * 100,
                  );
                  emitHud();
                  callbacksRef.current.onRoundEnd({
                    score: TARGET_SCORE,
                    livesRemaining: sim.lives,
                    accuracyPct: acc,
                    elapsedSeconds: Math.round(sim.elapsedSeconds),
                    status: 'Tuntas',
                    correctShots: sim.correctShots,
                    totalShots: sim.totalShots,
                  });
                  break;
                }

                if (nextWave !== prevWave) {
                  sim.wave = nextWave;
                  sim.statusBanner = WAVE_META[nextWave].title;
                  sim.bannerTimer = 2.6;
                  soundEngine.playWaveUp();
                }

                spawnEnemyGroup(sim.wave, sim.score);
                emitHud();
              } else {
                // Wrong target!
                enemy.hitFlashTimer = 0.28;
                triggerPlayerDamage(`Salah! Itu ${enemy.aksara.latin}`);
              }
              break;
            }
          }
        } else {
          // Enemy bullet hitting player
          const dist = Math.hypot(b.x - sim.player.x, b.y - sim.player.y);
          if (dist <= b.radius + sim.player.radius) {
            b.active = false;
            triggerPlayerDamage('Tertembak!');
          }
        }
      }

      // Particles & Decals
      for (const p of sim.particles) {
        if (!p.active) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) p.active = false;
      }

      for (let i = sim.tracks.length - 1; i >= 0; i--) {
        sim.tracks[i].alpha -= dt * 0.09;
        if (sim.tracks[i].alpha <= 0) sim.tracks.splice(i, 1);
      }

      for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
        const ft = sim.floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.life -= dt;
        if (ft.life <= 0) sim.floatingTexts.splice(i, 1);
      }
    };

    const drawArena = (ctx: CanvasRenderingContext2D) => {
      const sim = simRef.current;
      const t = sim.ambientTime;

      ctx.save();
      if (sim.shakeTimer > 0) {
        const mag = sim.shakeIntensity * (sim.shakeTimer / 0.25);
        ctx.translate(
          (Math.random() - 0.5) * mag * 2,
          (Math.random() - 0.5) * mag * 2,
        );
      }

      // 1. Base Terraced Sawah Terrain
      ctx.fillStyle = '#1E402C';
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      // Terraced sawah contours on top-left & bottom-left & right
      const drawTerracePatch = (
        x: number,
        y: number,
        w: number,
        h: number,
        color: string,
      ) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 26);
        ctx.fill();
        ctx.strokeStyle = 'rgba(130, 175, 108, 0.22)';
        ctx.lineWidth = 3;
        ctx.stroke();
      };

      drawTerracePatch(30, 32, 310, 185, '#254E35');
      drawTerracePatch(48, 52, 240, 130, '#2C5C3F');
      drawTerracePatch(30, 462, 310, 185, '#254E35');
      drawTerracePatch(48, 496, 240, 130, '#2C5C3F');
      drawTerracePatch(845, 32, 245, 195, '#254E35');
      drawTerracePatch(845, 455, 245, 195, '#254E35');

      // Subtle swaying paddy rice tufts inside terraces
      ctx.strokeStyle = 'rgba(163, 217, 119, 0.28)';
      ctx.lineWidth = 2;
      for (let gx = 68; gx < 280; gx += 46) {
        for (let gy = 74; gy < 170; gy += 36) {
          const sway = Math.sin(t * 2.1 + gx * 0.1) * 2.2;
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx + sway, gy - 9);
          ctx.moveTo(gx + 5, gy);
          ctx.lineTo(gx + 5 + sway, gy - 8);
          ctx.stroke();
        }
      }

      // 2. Priangan River Stream + Wooden Bridge (Sasak Kai)
      const riverX = 720;
      ctx.fillStyle = '#1B5366';
      ctx.beginPath();
      ctx.moveTo(riverX - 24, 0);
      ctx.bezierCurveTo(
        riverX + 26,
        WORLD_HEIGHT * 0.3,
        riverX - 30,
        WORLD_HEIGHT * 0.7,
        riverX + 16,
        WORLD_HEIGHT,
      );
      ctx.lineTo(riverX + 86, WORLD_HEIGHT);
      ctx.bezierCurveTo(
        riverX + 40,
        WORLD_HEIGHT * 0.7,
        riverX + 94,
        WORLD_HEIGHT * 0.3,
        riverX + 46,
        0,
      );
      ctx.closePath();
      ctx.fill();

      // Riverbank sandy edge
      ctx.strokeStyle = 'rgba(205, 184, 141, 0.35)';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Animated water shimmer ripples
      ctx.strokeStyle = 'rgba(147, 224, 240, 0.26)';
      ctx.lineWidth = 2;
      for (let ry = 40; ry < WORLD_HEIGHT - 30; ry += 54) {
        const offset = ((t * 28 + ry) % 54) - 27;
        const rx = riverX + 28 + Math.sin(ry * 0.015) * 14;
        ctx.beginPath();
        ctx.moveTo(rx - 10, ry + offset * 0.2);
        ctx.quadraticCurveTo(rx, ry + offset * 0.2 - 5, rx + 12, ry + offset * 0.2);
        ctx.stroke();
      }

      // 3. Central Sandstone Village Roads
      ctx.fillStyle = '#6C5D45';
      ctx.beginPath();
      ctx.roundRect(40, WORLD_HEIGHT / 2 - 56, WORLD_WIDTH - 80, 112, 18);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(WORLD_WIDTH / 2 - 58, 40, 116, WORLD_HEIGHT - 80, 18);
      ctx.fill();

      // Subtle stone road border & paving details
      ctx.strokeStyle = 'rgba(229, 198, 147, 0.16)';
      ctx.lineWidth = 2;
      ctx.strokeRect(48, WORLD_HEIGHT / 2 - 52, WORLD_WIDTH - 96, 104);

      // 4. Wooden Bridge (Sasak Kai) over the River
      const bridgeX = riverX - 18;
      const bridgeY = WORLD_HEIGHT / 2 - 64;
      const bridgeW = 114;
      const bridgeH = 128;
      ctx.fillStyle = '#5C3D2E';
      ctx.beginPath();
      ctx.roundRect(bridgeX, bridgeY, bridgeW, bridgeH, 8);
      ctx.fill();
      ctx.strokeStyle = '#3B251B';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Bridge wooden planks
      ctx.strokeStyle = '#7D5440';
      ctx.lineWidth = 2;
      for (let px = bridgeX + 10; px < bridgeX + bridgeW - 6; px += 12) {
        ctx.beginPath();
        ctx.moveTo(px, bridgeY + 6);
        ctx.lineTo(px, bridgeY + bridgeH - 6);
        ctx.stroke();
      }
      // Bridge side railings
      ctx.fillStyle = '#8C624C';
      ctx.fillRect(bridgeX - 2, bridgeY - 4, bridgeW + 4, 10);
      ctx.fillRect(bridgeX - 2, bridgeY + bridgeH - 6, bridgeW + 4, 10);

      // 5. Tank Track Marks
      for (const tr of sim.tracks) {
        ctx.save();
        ctx.translate(tr.x, tr.y);
        ctx.rotate(tr.angle);
        ctx.fillStyle = `rgba(22, 18, 12, ${tr.alpha})`;
        ctx.fillRect(-7, -14, 14, 4);
        ctx.fillRect(-7, 10, 14, 4);
        ctx.restore();
      }

      // 6. Carved Stone Gapura & Cover Obstacles
      for (const obs of ARENA_OBSTACLES) {
        // Drop shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.beginPath();
        ctx.roundRect(obs.x + 4, obs.y + 6, obs.w, obs.h, 12);
        ctx.fill();

        // Stone block body
        ctx.fillStyle = obs.kind === 'boulder' ? '#4B4F4A' : '#3E423E';
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 10);
        ctx.fill();

        // Stone highlight & Sundanese carved relief trim
        ctx.strokeStyle = obs.kind === 'gapura' ? '#C9A96E' : '#787E76';
        ctx.lineWidth = obs.kind === 'gapura' ? 2.5 : 2;
        ctx.stroke();

        // Inner carving / moss detail
        ctx.fillStyle = obs.kind === 'gapura' ? '#575B53' : '#5E635C';
        ctx.beginPath();
        ctx.roundRect(obs.x + 8, obs.y + 8, obs.w - 16, obs.h - 16, 6);
        ctx.fill();

        // Moss patch accent
        ctx.fillStyle = 'rgba(72, 142, 85, 0.42)';
        ctx.beginPath();
        ctx.arc(obs.x + 14, obs.y + 14, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // 7. Arena Perimeter Stone Wall
      ctx.strokeStyle = '#38463B';
      ctx.lineWidth = 22;
      ctx.strokeRect(11, 11, WORLD_WIDTH - 22, WORLD_HEIGHT - 22);
      ctx.strokeStyle = 'rgba(201, 169, 110, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(22, 22, WORLD_WIDTH - 44, WORLD_HEIGHT - 44);

      // 8. Enemy Tanks & Telegraph Sightlines
      for (const enemy of sim.enemies) {
        // Telegraph sightline before enemy fires
        if (enemy.telegraphTimer > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(enemy.x, enemy.y);
          ctx.lineTo(
            enemy.x + Math.cos(enemy.turretAngle) * 320,
            enemy.y + Math.sin(enemy.turretAngle) * 320,
          );
          ctx.stroke();
          ctx.restore();
        }

        // Tank Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(enemy.x + 3, enemy.y + 5, enemy.radius + 4, enemy.radius + 1, 0, 0, Math.PI * 2);
        ctx.fill();

        // Tank Body
        ctx.save();
        ctx.translate(enemy.x, enemy.y);
        ctx.rotate(enemy.bodyAngle);
        const bw = enemy.isMiniBoss ? 50 : 40;
        const bh = enemy.isMiniBoss ? 42 : 34;

        // Treads
        ctx.fillStyle = '#1E1E1E';
        ctx.fillRect(-bw / 2 - 2, -bh / 2 - 4, bw + 4, 7);
        ctx.fillRect(-bw / 2 - 2, bh / 2 - 3, bw + 4, 7);

        // Hull color
        ctx.fillStyle =
          enemy.hitFlashTimer > 0
            ? '#EF4444'
            : enemy.isMiniBoss
              ? '#7C2D12'
              : '#374151';
        ctx.beginPath();
        ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 7);
        ctx.fill();

        ctx.strokeStyle = enemy.isMiniBoss ? '#FBBF24' : '#94A3B8';
        ctx.lineWidth = enemy.isMiniBoss ? 2.8 : 1.8;
        ctx.stroke();
        ctx.restore();

        // Rotating Turret Barrel
        ctx.save();
        ctx.translate(enemy.x, enemy.y);
        ctx.rotate(enemy.turretAngle);
        ctx.fillStyle = enemy.isMiniBoss ? '#B45309' : '#475569';
        ctx.fillRect(0, -4.5, enemy.radius + 10, 9);
        if (enemy.telegraphTimer > 0) {
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.arc(enemy.radius + 10, 0, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // High-Contrast Aksara Sunda Shield Plaque directly centered on tank
        const plaqueR = enemy.isMiniBoss ? 22 : 18;
        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y, plaqueR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = enemy.isMiniBoss ? '#D97706' : '#1F2937';
        ctx.lineWidth = enemy.isMiniBoss ? 3 : 2.2;
        ctx.stroke();

        // Aksara Glyph Text
        ctx.fillStyle = '#111827';
        ctx.font = `700 ${enemy.isMiniBoss ? 25 : 22}px "Noto Sans Sundanese", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(enemy.aksara.glyph, enemy.x, enemy.y + 1);

        // Mini-Boss +20 badge cleanly perched above hull
        if (enemy.isMiniBoss) {
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.roundRect(enemy.x - 18, enemy.y - plaqueR - 18, 36, 15, 4);
          ctx.fill();
          ctx.fillStyle = '#1C1917';
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillText('+20', enemy.x, enemy.y - plaqueR - 10);
        }
      }

      // 9. Player Tank ("Maung Baja")
      const p = sim.player;
      const blinkSkip =
        p.invulnTimer > 0 && Math.floor(p.invulnTimer * 14) % 2 === 0;

      if (!blinkSkip) {
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.beginPath();
        ctx.ellipse(p.x + 3, p.y + 5, 25, 22, 0, 0, Math.PI * 2);
        ctx.fill();

        // Body
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.bodyAngle);
        ctx.fillStyle = '#1A241E';
        ctx.fillRect(-21, -19, 42, 7);
        ctx.fillRect(-21, 12, 42, 7);

        ctx.fillStyle = p.hitFlashTimer > 0 ? '#EF4444' : '#2D6A4F';
        ctx.beginPath();
        ctx.roundRect(-19, -15, 38, 30, 7);
        ctx.fill();
        ctx.strokeStyle = '#E5A93C';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.restore();

        // Turret & Barrel with recoil
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.turretAngle);
        ctx.fillStyle = '#E5A93C';
        ctx.fillRect(6 - p.recoil, -4.5, 24, 9);
        ctx.fillStyle = '#1B4332';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#E5A93C';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }

      // Invulnerability Shield Ring
      if (p.invulnTimer > 0) {
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.72)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + 9, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 10. Bullets
      for (const b of sim.bullets) {
        if (!b.active) continue;
        ctx.fillStyle = b.fromPlayer ? '#FDE68A' : '#FCA5A5';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius + 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = b.fromPlayer ? '#E5A93C' : '#EF4444';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 11. Pooled Particles
      for (const pt of sim.particles) {
        if (!pt.active) continue;
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 12. Floating Damage / Points Callouts
      for (const ft of sim.floatingTexts) {
        ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
        ctx.fillStyle = '#0B1710';
        ctx.font = '700 16px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      // 13. Subtle Aim Reticle when Playing
      if (statusRef.current === 'PLAYING' && sim.hasPointerMoved) {
        ctx.strokeStyle = 'rgba(229, 169, 60, 0.85)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(sim.mouseX, sim.mouseY, 12, 0, Math.PI * 2);
        ctx.moveTo(sim.mouseX - 17, sim.mouseY);
        ctx.lineTo(sim.mouseX - 7, sim.mouseY);
        ctx.moveTo(sim.mouseX + 7, sim.mouseY);
        ctx.lineTo(sim.mouseX + 17, sim.mouseY);
        ctx.moveTo(sim.mouseX, sim.mouseY - 17);
        ctx.lineTo(sim.mouseX, sim.mouseY - 7);
        ctx.moveTo(sim.mouseX, sim.mouseY + 7);
        ctx.lineTo(sim.mouseX, sim.mouseY + 17);
        ctx.stroke();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      stepSimulation(dt);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawArena(ctx);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updatePointerCoords = (
    clientX: number,
    clientY: number,
    pointerType: string,
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const worldAspect = WORLD_WIDTH / WORLD_HEIGHT;
    const rectAspect = rect.width / Math.max(1, rect.height);

    let renderW = rect.width;
    let renderH = rect.height;
    let offsetX = 0;
    let offsetY = 0;

    if (rectAspect > worldAspect) {
      renderW = rect.height * worldAspect;
      offsetX = (rect.width - renderW) / 2;
    } else {
      renderH = rect.width / worldAspect;
      offsetY = (rect.height - renderH) / 2;
    }

    simRef.current.mouseX = clamp(
      ((clientX - rect.left - offsetX) / Math.max(1, renderW)) * WORLD_WIDTH,
      0,
      WORLD_WIDTH,
    );
    simRef.current.mouseY = clamp(
      ((clientY - rect.top - offsetY) / Math.max(1, renderH)) * WORLD_HEIGHT,
      0,
      WORLD_HEIGHT,
    );

    if (pointerType === 'mouse') {
      simRef.current.hasPointerMoved = true;
      simRef.current.aimMode = 'mouse';
    } else {
      simRef.current.hasPointerMoved = false;
      simRef.current.aimMode = 'touchSpot';
      simRef.current.player.turretAngle = Math.atan2(
        simRef.current.mouseY - simRef.current.player.y,
        simRef.current.mouseX - simRef.current.player.x,
      );
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (statusRef.current !== 'PLAYING') return;
    if (e.pointerType === 'touch' && e.buttons === 0) return;
    updatePointerCoords(e.clientX, e.clientY, e.pointerType);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (statusRef.current !== 'PLAYING') return;
    updatePointerCoords(e.clientX, e.clientY, e.pointerType);
    if (e.button === 0 || e.pointerType === 'touch' || e.pointerType === 'pen') {
      simRef.current.justPressedShoot = true;
    }
  };

  return (
    <canvas
      ref={canvasRef}
      width={WORLD_WIDTH}
      height={WORLD_HEIGHT}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onContextMenu={(e) => e.preventDefault()}
      className="w-full h-full object-contain touch-none select-none cursor-crosshair block"
    />
  );
};
