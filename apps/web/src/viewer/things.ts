/**
 * The things a rope can be shown tied to: a plate with a hole and a post, of wood, and a ring of metal.
 * Their sizes are in rope diameters, so that they suit any rope.
 */
import {
  CylinderGeometry,
  TorusGeometry,
  DataTexture,
  ExtrudeGeometry,
  LinearMipmapLinearFilter,
  Mesh,
  MeshPhysicalMaterial,
  Path,
  Quaternion,
  RepeatWrapping,
  RGBAFormat,
  Shape,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
} from 'three';
import type { WoodImages } from './wood.ts';
import type { WoodReply } from './wood.worker.ts';
import type { Point3 } from '@idontknot/core';

export type ThingKind = 'plate' | 'post' | 'ring' | 'bundle';

export interface SceneObject {
  readonly kind: ThingKind;
  /** Where its middle is. */
  readonly at: Point3;
  /** The way it faces: across a plate, along a post or a bundle, through a ring. */
  readonly axis: Point3;
  /** The diameter of the rope it is made for: its sizes are in those. */
  readonly scale: number;
  /** How long a post or a bundle is, in rope diameters. */
  readonly length?: number;
  /** How thick a post is, its radius in rope diameters: a knot may be tied round a thicker one than usual. */
  readonly radius?: number;
  /**
   * Of a bundle, which a cord is bound round: half its width, under the knot, and half its thickness, in rope
   * diameters; and how round its edges are, their radius. It is as wide as the knot tied on it.
   */
  readonly half?: number;
  readonly thick?: number;
  readonly corner?: number;
  /** And its colour, as a number of three bytes: canvas, unless it says. */
  readonly colour?: number;
}

/** The half side and the thickness of a plate, the radius of its hole, and the radius and height of a post. */
export const PLATE_HALF = 2.6;
export const PLATE_THICKNESS = 0.7;
export const PLATE_HOLE = 0.62;
export const POST_RADIUS = 1.05;
export const POST_HEIGHT = 5;
/** The radius of a ring, to the middle of its bar, and the radius of its bar: a ring of the size of a climber's. */
export const RING_RADIUS = 2.2;
export const RING_BAR = 0.32;
/** Half the width and half the thickness of a bundle, how round its edges are, and how long it is, unless it says. */
export const BUNDLE_HALF = 9;
export const BUNDLE_THICK = 2.2;
export const BUNDLE_CORNER = 2.2;
export const BUNDLE_LENGTH = 30;

function geometryOf(thing: SceneObject): BufferGeometry {
  const k = thing.scale;
  if (thing.kind === 'post') {
    const radius = (thing.radius ?? POST_RADIUS) * k;
    return new CylinderGeometry(radius, radius, (thing.length ?? POST_HEIGHT) * k, 48);
  }
  if (thing.kind === 'ring') return new TorusGeometry(RING_RADIUS * k, RING_BAR * k, 32, 128);
  if (thing.kind === 'bundle') {
    // seen along itself: as wide as it says and as thick, its edges round
    const [half, thick] = [(thing.half ?? BUNDLE_HALF) * k, (thing.thick ?? BUNDLE_THICK) * k];
    const corner = Math.min((thing.corner ?? BUNDLE_CORNER) * k, half, thick);
    const long = (thing.length ?? BUNDLE_LENGTH) * k;
    const shape = new Shape();
    shape.moveTo(-half + corner, -thick);
    shape.lineTo(half - corner, -thick);
    shape.absarc(half - corner, -thick + corner, corner, -Math.PI / 2, 0, false);
    shape.lineTo(half, thick - corner);
    shape.absarc(half - corner, thick - corner, corner, 0, Math.PI / 2, false);
    shape.lineTo(-half + corner, thick);
    shape.absarc(-half + corner, thick - corner, corner, Math.PI / 2, Math.PI, false);
    shape.lineTo(-half, -thick + corner);
    shape.absarc(-half + corner, -thick + corner, corner, Math.PI, (3 * Math.PI) / 2, false);
    // its two ends a little rounded, as the ends of a parcel are
    const bevel = Math.min(0.25 * k, corner / 2);
    const geometry = new ExtrudeGeometry(shape, {
      depth: long - 2 * bevel,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel,
      bevelSegments: 4,
      curveSegments: 24,
    });
    // drawn lying along +y, its thickness towards the eye
    geometry.translate(0, 0, -long / 2 + bevel);
    geometry.rotateX(Math.PI / 2);
    return geometry;
  }
  const side = PLATE_HALF * k;
  const shape = new Shape();
  shape.moveTo(-side, -side);
  shape.lineTo(side, -side);
  shape.lineTo(side, side);
  shape.lineTo(-side, side);
  shape.lineTo(-side, -side);
  const hole = new Path();
  hole.absarc(0, 0, PLATE_HOLE * k, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const bevel = 0.08 * k;
  const geometry = new ExtrudeGeometry(shape, {
    depth: PLATE_THICKNESS * k - 2 * bevel,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 48,
  });
  geometry.translate(0, 0, -(PLATE_THICKNESS * k) / 2 + bevel);
  return geometry;
}

/** The textures of a piece of wood: its colour, its relief and how rough it is. */
interface WoodMaps {
  readonly map: DataTexture;
  readonly bumpMap: DataTexture;
  readonly roughnessMap: DataTexture;
}

/** The wood of every thing, computed once in a worker: the side of a board or a post, and the end of a post. */
let wood: { side: WoodMaps; round: WoodMaps; end: WoodMaps } | null = null;
let asked: Promise<void> | null = null;

function mapsOf(images: WoodImages): WoodMaps {
  const texture = (data: Uint8Array, coloured: boolean): DataTexture => {
    const made = new DataTexture(data, images.width, images.height, RGBAFormat);
    made.wrapS = made.wrapT = RepeatWrapping;
    made.minFilter = LinearMipmapLinearFilter;
    made.generateMipmaps = true;
    made.anisotropy = 8;
    if (coloured) made.colorSpace = SRGBColorSpace;
    made.needsUpdate = true;
    return made;
  };
  return {
    map: texture(images.colour, true),
    // one picture serves both: the relief is read from its red, the roughness from its green
    bumpMap: texture(images.detail, false),
    roughnessMap: texture(images.detail, false),
  };
}

/** Whether the wood has been computed. Until it has, things are drawn in a plain colour of wood. */
export function woodIsReady(): boolean {
  return wood !== null;
}

/** Asks for the wood to be computed, once; the promise is kept when it has been. */
export function askForWood(): Promise<void> {
  asked ??= new Promise<void>((resolve) => {
    const worker = new Worker(new URL('./wood.worker.ts', import.meta.url), { type: 'module' });
    worker.addEventListener('message', (event: MessageEvent<WoodReply>) => {
      wood = { side: mapsOf(event.data.side), round: mapsOf(event.data.round), end: mapsOf(event.data.end) };
      worker.terminate();
      resolve();
    });
    worker.postMessage(null);
  });
  return asked;
}

/** A material of wood with these maps, turned and repeated as given: oiled, a little shiny, a little rough. */
function woodWith(maps: WoodMaps | undefined, place: (texture: DataTexture) => void): MeshPhysicalMaterial {
  if (!maps) return new MeshPhysicalMaterial({ color: 0x8a5a34, roughness: 0.75 });
  const [map, bumpMap, roughnessMap] = [maps.map.clone(), maps.bumpMap.clone(), maps.roughnessMap.clone()];
  for (const texture of [map, bumpMap, roughnessMap]) {
    place(texture);
    texture.needsUpdate = true;
  }
  return new MeshPhysicalMaterial({
    map,
    bumpMap,
    bumpScale: 1.2,
    roughnessMap,
    roughness: 1,
    // oiled, not varnished: a little sheen, and no mirror along its edges
    clearcoat: 0.06,
    clearcoatRoughness: 0.75,
    sheen: 0.12,
    sheenRoughness: 0.7,
  });
}

/**
 * The wood of a thing, face by face. A plate is a board: the grain runs across its faces and along its edges.
 * A post is a round of timber, turned: the grain runs straight along its side, and its ends show the rings
 * round its heart.
 */
function woodFor(thing: SceneObject): MeshPhysicalMaterial[] {
  const k = thing.scale;
  if (thing.kind === 'plate') {
    // an extruded shape takes its texture coordinates from its own size, from -side to side
    const side = 2 * PLATE_HALF * k;
    const across = (texture: DataTexture): void => {
      texture.repeat.set(1 / side, 1 / side);
      texture.offset.set(0.5, 0.5);
    };
    return [woodWith(wood?.side, across), woodWith(wood?.side, across)];
  }
  // round the post the image goes once, and the grain runs along it: the image is turned a quarter
  const along = (texture: DataTexture): void => {
    texture.rotation = Math.PI / 2;
    texture.center.set(0.5, 0.5);
    texture.repeat.set((thing.length ?? POST_HEIGHT) / (2 * Math.PI * (thing.radius ?? POST_RADIUS)), 1);
  };
  return [woodWith(wood?.round, along), woodWith(wood?.end, () => undefined), woodWith(wood?.end, () => undefined)];
}

/**
 * The metal of a ring: aluminium, as climbing hardware is, lit by what the room around it shows in it, a
 * little dulled by use.
 */
function metal(): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    color: 0xc4c8cf,
    metalness: 1,
    roughness: 0.3,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
  });
}

/** The colour of canvas, as a furled sail is; and of the brown paper a parcel is wrapped in. */
export const CANVAS = 0xcfc4a8;
export const BROWN_PAPER = 0xa9824f;

/** What a bundle is wrapped in: cloth or paper of its colour, dull. */
function wrapping(colour: number): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({ color: colour, roughness: 0.95, metalness: 0, sheen: 0.25, sheenRoughness: 0.9 });
}

/** Whether a thing is of wood, which is computed before it can be drawn in its grain. */
export const isWooden = (thing: SceneObject): boolean => thing.kind === 'plate' || thing.kind === 'post';

/** The mesh of a thing, in wood, in metal or in its wrapping, placed and turned as it says. */
export function meshOf(thing: SceneObject): Mesh {
  const mesh = new Mesh(
    geometryOf(thing),
    isWooden(thing) ? woodFor(thing) : thing.kind === 'bundle' ? wrapping(thing.colour ?? CANVAS) : metal(),
  );
  // a plate is drawn facing +z, a post standing along +y and a bundle lying along it, a ring round +z
  const drawn = thing.kind === 'post' || thing.kind === 'bundle' ? new Vector3(0, 1, 0) : new Vector3(0, 0, 1);
  mesh.quaternion.copy(new Quaternion().setFromUnitVectors(drawn, new Vector3(...thing.axis).normalize()));
  mesh.position.set(...thing.at);
  return mesh;
}
