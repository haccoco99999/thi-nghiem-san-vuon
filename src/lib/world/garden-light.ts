// The garden's sun and its sky light (the cool fill whose occlusion darkens what the sky cannot see), and their
// shadows. The reference lit a landscape with one shadow map over all of it; on a lab table, where a rat's foot is a
// few centimetres long, that map's texels (1.5 cm) and biases (3 to 4 cm) left a gap between things and their shadows,
// so things seemed to float above the table. On a GPU both lights are three's SunLight, and near a table their shadows
// are two cascades fitted to the view (three's SunLightShadow): the near one fine enough for a rat's foot, with biases
// of about one of its texels, the far one for the garden behind. Over the whole garden they keep the reference's one
// map, so the home page still looks as its poster was rendered. A software renderer pays for every lookup a pixel
// makes (both cascades of both lights), so it keeps the reference's two directional lights.
// The STAGE kit moves both lights for its samples (across the sun's disk, over the sky dome) as it moves its own.
import type { Shot } from './garden';

type V3 = [number, number, number];
/** one shadow map over the whole garden, as the reference has it: the box it covers around `center`, how far the
 *  light stands from there (its shadow camera looks from there), the depth range and the biases for that scale */
type Wide = { center: V3; half: number; dist: number; far: number; bias: number; normalBias: number };

const SUN = { color: '#ffe0ba', power: 3.5, dist: 45, soft: 2.2 };
const SKY = { color: '#a9c9ff', power: 0.9, dist: 30, spread: 0.9 };
const WIDE_SUN: Wide = { center: [0, 0, 0], half: 15, dist: SUN.dist, far: 110, bias: -0.0004, normalBias: 0.03 };
const WIDE_SKY: Wide = { center: [0, 1, 0], half: 13, dist: SKY.dist, far: 2 * SKY.dist, bias: -0.0006, normalBias: 0.03 };
/** near a table: the normal offset and the depth bias, in texels of the near cascade */
const NORMAL_TEXELS = 1.2, DEPTH_TEXELS = 1;

/**
 * How far from the camera the cascades reach, or null for the one map over the whole garden (the camera far away, or
 * looking at no table). three splits the reach about a quarter of the way out: the reach is long enough for the table
 * to lie in the near cascade and for the garden behind it to be in the far one, and no longer, as a shorter reach
 * gives finer texels. d: the camera's distance to its target; off: how far the target is from the nearest table.
 */
export function shadowReach(d: number, off: number): number | null {
  if (d > 20 || off > 3) return null;
  return Math.min(64, Math.max(16, 4 * d + 6, d + 20));
}

export type GardenLights = {
  /** the shot the camera takes now (d: its distance to the target): the shadows are fitted to it, and drawn again
   *  when it has moved (the cascades follow the camera) */
  view(v: Shot, d: number, aspect: number): void;
};

/** sun: the direction the sunlight comes from (a unit vector); tables: where the lab tables stand; fit: false for
 *  the reference's lights (a software renderer) */
export async function createGardenLights(kits: any, S: any, o: { sun: any; sunMap: number; skyMap: number; tables: V3[]; fit: boolean }): Promise<GardenLights> {
  const { THREE, K } = kits;
  if (!o.fit) {
    K.sun(S, { pos: o.sun.clone().multiplyScalar(SUN.dist).toArray(), target: WIDE_SUN.center, color: SUN.color, power: SUN.power, size: WIDE_SUN.half, soft: SUN.soft, mapSize: o.sunMap, far: WIDE_SUN.far, normalBias: WIDE_SUN.normalBias });
    K.skyLight(S, { color: SKY.color, power: SKY.power, size: WIDE_SKY.half, center: WIDE_SKY.center, mapSize: o.skyMap, spread: SKY.spread });
    return { view() {} };
  }
  // three's addons, loaded with the kits' first stage (never on the home page's first view)
  const [{ SunLight }, { SunLightShadow }] = (await Promise.all([
    import('three/addons/lights/SunLight.js'),
    import('three/addons/lights/SunLightShadow.js'),
  ])) as [any, any];
  const dir = new THREE.Vector3();

  // The cascades are three's own. The one wide map is drawn in the first cascade's place, used at every depth, and
  // the second cascade looks at an empty box far below the ground (it uses SunLightShadow's internals: three 0.187).
  class GardenShadow extends SunLightShadow {
    reach: number | null = null;
    constructor(public wide: Wide) { super(); }
    updateMatrices(light: any, viewCamera: any) {
      if (this.reach != null) {
        this.camera.far = this.reach;
        super.updateMatrices(light, viewCamera);
        const c = this._cameras[0], texel = (c.right - c.left) / (this.mapSize.x * this._viewports[0].z);
        this.normalBias = NORMAL_TEXELS * texel;
        this.bias = (-DEPTH_TEXELS * texel) / (c.far - c.near);
        return;
      }
      const w = this.wide, c = this._cameras[0], e = this._cameras[1];
      dir.setFromMatrixPosition(light.matrixWorld).normalize();      // a sun light shines from there to the origin
      c.position.set(w.center[0] + dir.x * w.dist, w.center[1] + dir.y * w.dist, w.center[2] + dir.z * w.dist);
      c.up.set(0, 1, 0);
      c.lookAt(w.center[0], w.center[1], w.center[2]);
      c.left = -w.half; c.right = w.half; c.top = w.half; c.bottom = -w.half; c.near = 0.5; c.far = w.far;
      e.position.set(0, -1e4, 0); e.up.set(0, 0, 1); e.lookAt(0, -2e4, 0);
      e.left = -1e-3; e.right = 1e-3; e.top = 1e-3; e.bottom = -1e-3; e.near = 0.5; e.far = 1;
      for (const k of [c, e]) {
        k.coordinateSystem = this.camera.coordinateSystem; k._reversedDepth = this.camera.reversedDepth;
        k.updateProjectionMatrix(); k.updateMatrixWorld();
      }
      this._viewports[0].set(0, 0, 1, 1); this._viewports[1].set(1, 0, 1, 1);
      this._cascadeData[0].set(-1e10, 1e10, 1e10, 0); this._cascadeData[1].set(1e10, 1e10, 1e10, 0);
      this._updateMatrix(c, this._matrices[0], this._frustums[0], this._viewports[0]);
      this._updateMatrix(e, this._matrices[1], this._frustums[1], this._viewports[1]);
      this.bias = w.bias; this.normalBias = w.normalBias;
    }
  }
  const light = (color: string, power: number, mapSize: number, wide: Wide) => {
    const l = new SunLight(color, power);
    l.shadow = new GardenShadow(wide);
    l.shadow.mapSize.setScalar(mapSize);
    l.castShadow = true;
    S.scene.add(l);
    return l;
  };
  const sun = light(SUN.color, SUN.power, o.sunMap, WIDE_SUN);
  sun.position.copy(o.sun).multiplyScalar(SUN.dist);
  S.softLights.push({ light: sun, radius: SUN.soft });
  const sky = light(SKY.color, SKY.power, o.skyMap, WIDE_SKY);
  sky.target = new THREE.Object3D();                         // the kit places a sky light around its target
  sky.position.set(0.15, 1, 0.1).multiplyScalar(SKY.dist);
  S.skyLights.push({ light: sky, dist: SKY.dist, spread: SKY.spread });

  const shadows = [sun.shadow, sky.shadow];
  let fitted: { reach: number | null; shot: Shot; aspect: number } | null = null;
  const moved = (a: Shot, b: Shot, d: number) =>
    Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]) > 0.01 * d
    || Math.hypot(a.target[0] - b.target[0], a.target[1] - b.target[1], a.target[2] - b.target[2]) > 0.01 * d
    || Math.abs(a.fov - b.fov) > 0.2
    || Math.abs((a.shift?.[0] ?? 0) - (b.shift?.[0] ?? 0)) + Math.abs((a.shift?.[1] ?? 0) - (b.shift?.[1] ?? 0)) > 0.01;
  return {
    view(v, d, aspect) {
      let off = Infinity;
      for (const t of o.tables) off = Math.min(off, Math.hypot(v.target[0] - t[0], v.target[2] - t[2]));
      const reach = shadowReach(d, off);
      if (fitted && fitted.reach === reach && (reach == null || (fitted.aspect === aspect && !moved(fitted.shot, v, d)))) return;
      fitted = { reach, shot: v, aspect };
      for (const s of shadows) s.reach = reach;
      S.renderer.shadowMap.needsUpdate = true;
    },
  };
}
