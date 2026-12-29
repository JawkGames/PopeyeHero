// One unit system for the simulation, shore, camera and effects.
export const AREA_FACTOR = 6;
export const ARENA_SCALE = Math.sqrt(AREA_FACTOR);
export const ARENA_RADIUS = 10 * ARENA_SCALE;
export const PLAYER_RADIUS = 9.36 * ARENA_SCALE;
export const CAMERA_WIDTH = 18;
export const MAX_ENEMIES = 112;
export const MAX_SHOTS = 720;
export const MAX_DROPS = 180;
export const enemyLimit = (wave, region, boss = false) =>
  boss ? 28 + region * 2 : Math.min(MAX_ENEMIES, 44 + wave * 16 + region * 5);
// Hand positions and projectile launch point relative to the sailor's heading.
// Model rig uses the same handedness; these offsets are world units.
export function muzzle(p, hand = 1, lane = 0) {
  const side = hand * 0.40 + lane, ahead = 1.07;
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw);
  return { x: p.x + c * side + s * ahead, z: p.z - s * side + c * ahead, y: 1.18 };
}
