import { COLLECTIBLE_WORDS, POWER_UPS } from '../data/economy';
import { OBSTACLES } from '../data/worlds';
import { ObstacleDef, PowerUpType } from '../types/game';
import { CollectibleKind } from './obstacleRenderer';

export interface ObstacleEntity {
  active: boolean;
  id: number;
  def: ObstacleDef;
  lane: number; // 0, 1, 2 (floating during lateral moving animation)
  baseLane: number;
  z: number; // Metric Z: 0 = player plane, negative = ahead (-130m), positive = passed (+12m)
  moveDir: number;
  passed: boolean;
  hit: boolean;
}

export interface CollectibleEntity {
  active: boolean;
  id: number;
  kind: CollectibleKind;
  lane: number;
  z: number; // Metric Z: 0 = player plane, negative = ahead
  yOffset: number; // Height in meters above track surface
  letter?: string;
  powerUpType?: PowerUpType;
  collected: boolean;
}

export const TRACK_SPAWN_Z = -132;
export const TRACK_DESPAWN_Z = 14;

export class TrackGenerator {
  private obstaclePool: ObstacleEntity[] = [];
  private collectiblePool: CollectibleEntity[] = [];
  private nextId = 1;
  private waveCooldownM = 18;
  private letterSpawnTimer = 4.2;
  private powerUpSpawnTimer = 7.5;

  constructor(poolSizeObstacles = 55, poolSizeCollectibles = 160) {
    const defaultObs = OBSTACLES[0];
    for (let i = 0; i < poolSizeObstacles; i++) {
      this.obstaclePool.push({
        active: false,
        id: 0,
        def: defaultObs,
        lane: 1,
        baseLane: 1,
        z: TRACK_SPAWN_Z,
        moveDir: 1,
        passed: false,
        hit: false,
      });
    }
    for (let i = 0; i < poolSizeCollectibles; i++) {
      this.collectiblePool.push({
        active: false,
        id: 0,
        kind: 'coin',
        lane: 1,
        z: TRACK_SPAWN_Z,
        yOffset: 0,
        collected: false,
      });
    }
  }

  public reset() {
    this.obstaclePool.forEach((o) => {
      o.active = false;
    });
    this.collectiblePool.forEach((c) => {
      c.active = false;
    });
    this.waveCooldownM = 20;
    this.letterSpawnTimer = 3.5;
    this.powerUpSpawnTimer = 6.5;
  }

  public getActiveObstacles(): ObstacleEntity[] {
    return this.obstaclePool.filter((o) => o.active);
  }

  public getActiveCollectibles(): CollectibleEntity[] {
    return this.collectiblePool.filter((c) => c.active && !c.collected);
  }

  private allocObstacle(def: ObstacleDef, lane: number, z: number): ObstacleEntity | null {
    const slot = this.obstaclePool.find((o) => !o.active);
    if (!slot) return null;
    slot.active = true;
    slot.id = this.nextId++;
    slot.def = def;
    slot.lane = lane;
    slot.baseLane = lane;
    slot.z = z;
    slot.moveDir = Math.random() < 0.5 ? 1 : -1;
    slot.passed = false;
    slot.hit = false;
    return slot;
  }

  private allocCollectible(
    kind: CollectibleKind,
    lane: number,
    z: number,
    yOffset = 0,
    letter?: string,
    powerUpType?: PowerUpType
  ): CollectibleEntity | null {
    const slot = this.collectiblePool.find((c) => !c.active);
    if (!slot) return null;
    slot.active = true;
    slot.id = this.nextId++;
    slot.kind = kind;
    slot.lane = lane;
    slot.z = z;
    slot.yOffset = yOffset;
    slot.letter = letter;
    slot.powerUpType = powerUpType;
    slot.collected = false;
    return slot;
  }

  public update(
    dt: number,
    metersPerSec: number,
    distanceM: number,
    activeWordIndex: number,
    collectedLettersMask: boolean[],
    onObstaclePassed: () => void
  ) {
    const difficulty = Math.min(6, 1 + Math.floor(distanceM / 450));

    // Advance obstacles toward player (negative Z -> 0 -> +Z)
    for (const obs of this.obstaclePool) {
      if (!obs.active) continue;
      const len = obs.def.lengthScale ?? 1.2;
      let extraApproach = 0;
      if (obs.def.id === 'robotic_transport_pod') extraApproach = 9.0;
      else if (obs.def.id === 'climbable_moving_carrier') extraApproach = 3.5;

      obs.z += (metersPerSec + extraApproach) * dt;

      // Lateral moving obstacles (weave cleanly between lanes 0..2)
      if (
        obs.def.category === 'MOVING' &&
        obs.def.moveSpeed &&
        obs.def.id !== 'robotic_transport_pod'
      ) {
        obs.lane += obs.moveDir * obs.def.moveSpeed * dt;
        if (obs.lane > 2) {
          obs.lane = 2;
          obs.moveDir = -1;
        } else if (obs.lane < 0) {
          obs.lane = 0;
          obs.moveDir = 1;
        }
      }

      if (!obs.passed && obs.z - len * 0.5 > 1.2) {
        obs.passed = true;
        if (!obs.hit) {
          onObstaclePassed();
        }
      }

      if (obs.z - len * 0.5 > TRACK_DESPAWN_Z) {
        obs.active = false;
      }
    }

    // Advance collectibles toward player
    for (const col of this.collectiblePool) {
      if (!col.active) continue;
      col.z += metersPerSec * dt;
      if (col.z > TRACK_DESPAWN_Z || col.collected) {
        col.active = false;
      }
    }

    // Spawn waves procedurally in metric space
    this.waveCooldownM -= metersPerSec * dt;
    this.letterSpawnTimer -= dt;
    this.powerUpSpawnTimer -= dt;

    if (this.waveCooldownM <= 0) {
      const longestLen = this.spawnGuaranteedValidWave(
        difficulty,
        activeWordIndex,
        collectedLettersMask
      );
      const baseGap = Math.max(19, 27 - difficulty * 1.15);
      this.waveCooldownM = longestLen + baseGap;
    }
  }

  private spawnGuaranteedValidWave(
    difficulty: number,
    activeWordIndex: number,
    collectedLettersMask: boolean[]
  ): number {
    const eligible = OBSTACLES.filter((o) => o.minDifficulty <= difficulty);
    const nonMoving = eligible.filter((o) => o.category !== 'MOVING');
    const pool = nonMoving.length > 0 ? nonMoving : eligible;
    const climbPool = eligible.filter((o) => o.category === 'CLIMBABLE');

    // Guarantee at least one completely clear survival lane!
    const safeLane = Math.floor(Math.random() * 3);
    const otherLanes = [0, 1, 2].filter((l) => l !== safeLane);

    // Choose how many obstacle lanes to fill (1 or 2 based on difficulty)
    const blockBothOther =
      difficulty >= 2 && Math.random() < Math.min(0.72, 0.28 + difficulty * 0.09);
    const obstacleLanes = blockBothOther
      ? otherLanes
      : [otherLanes[Math.floor(Math.random() * otherLanes.length)]];

    const allowMoving = difficulty >= 2 && Math.random() < 0.24;
    let maxWaveLen = 2.0;

    // Occasionally make a climbable train/truck appear reliably (~34% of waves)
    const forceClimbIdx =
      climbPool.length > 0 && Math.random() < 0.36 ? 0 : -1;

    obstacleLanes.forEach((lane, idx) => {
      let def: ObstacleDef;
      if (idx === forceClimbIdx) {
        def = climbPool[Math.floor(Math.random() * climbPool.length)];
      } else if (allowMoving && idx === 0) {
        const movingPool = eligible.filter((o) => o.category === 'MOVING');
        def = movingPool[Math.floor(Math.random() * movingPool.length)] || pool[0];
      } else {
        def = pool[Math.floor(Math.random() * pool.length)];
      }

      const len = def.lengthScale ?? 1.2;
      maxWaveLen = Math.max(maxWaveLen, len);
      // Align obstacle front edge reasonably near TRACK_SPAWN_Z so long objects don't clip behind earlier waves
      const centerZ = TRACK_SPAWN_Z - len * 0.5;
      this.allocObstacle(def, lane, centerZ);

      // Place reward coins over LOW jumpable obstacles!
      if (def.category === 'LOW' && Math.random() < 0.72) {
        this.allocCollectible('coin', lane, centerZ, 1.75);
      }

      // Place a rewarding line of coins (or occasional key) along the roof of CLIMBABLE objects!
      if (def.category === 'CLIMBABLE') {
        const roofY = (def.climbableTopY ?? 1.9) + 0.55;
        const bodyLen = def.hasRamp ? len - 3.4 : len;
        const bodyCenterZ = def.hasRamp ? centerZ - 1.7 : centerZ;
        const coinCount = Math.min(6, Math.max(3, Math.floor(bodyLen / 2.6)));
        for (let ci = 0; ci < coinCount; ci++) {
          const cz =
            bodyCenterZ + bodyLen * 0.36 - (ci / Math.max(1, coinCount - 1)) * (bodyLen * 0.72);
          if (ci === Math.floor(coinCount / 2) && Math.random() < 0.25) {
            this.allocCollectible('key', lane, cz, roofY + 0.15);
          } else {
            this.allocCollectible('coin', lane, cz, roofY);
          }
        }
      }
    });

    // Safe lane collectibles (coin trail, letter, key, token, or power-up)
    const safePattern = Math.random();
    const safeZ = TRACK_SPAWN_Z - 1.5;

    if (this.letterSpawnTimer <= 0) {
      const wordDef = COLLECTIBLE_WORDS[activeWordIndex % COLLECTIBLE_WORDS.length];
      const missingIndices = wordDef.word
        .split('')
        .map((_, idx) => idx)
        .filter((idx) => !collectedLettersMask[idx]);

      if (missingIndices.length > 0) {
        const pickIdx = missingIndices[Math.floor(Math.random() * missingIndices.length)];
        this.allocCollectible('letter', safeLane, safeZ, 0.75, wordDef.word[pickIdx]);
        this.letterSpawnTimer = 5.0;
        return maxWaveLen;
      }
    }

    if (this.powerUpSpawnTimer <= 0) {
      const pu = POWER_UPS[Math.floor(Math.random() * POWER_UPS.length)];
      this.allocCollectible('powerup', safeLane, safeZ, 0.85, undefined, pu.id);
      this.powerUpSpawnTimer = 10.0;
      return maxWaveLen;
    }

    if (safePattern < 0.11) {
      this.allocCollectible('key', safeLane, safeZ, 0.85);
    } else if (safePattern < 0.2) {
      this.allocCollectible('token', safeLane, safeZ, 0.85);
    } else {
      for (let i = 0; i < 4; i++) {
        this.allocCollectible('coin', safeLane, safeZ - i * 2.4, 0.55);
      }
    }

    return maxWaveLen;
  }
}
