import {
  checkDocument,
  checkFrame,
  checkMethod,
  closeOpenComponents,
  cutCurve,
  diagramFromGeometry,
  framePolylines,
  isPlanar,
  joinComponents,
  jonesPolynomial,
  MAX_CROSSINGS_FOR_STATE_SUM,
  joinedAcross,
  ledBy,
  ropeEndsShareOneFace,
  strandOf,
  writhe,
  type Frame,
  type KnotDocument,
  type FrameCurve,
  type Diagram,
  type Point3,
} from '@idontknot/core';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Diagram2D } from '../diagram/Diagram2D.tsx';
import { Tabs, tabPanel } from '../Tabs.tsx';
import { ropeColour } from '../viewer/materials.ts';
import { useRope } from '../viewer/RopeChoice.tsx';
import { RopeSelect } from '../viewer/RopeSelect.tsx';
import { RopeView, VIEW_MARGINS } from '../viewer/RopeView.tsx';
import { LIGHT_FROM_ABOVE, LIGHT_FROM_THE_SIDE, type Stretch } from '../viewer/RopeViewport.ts';
import { useDiscipline } from '../DisciplineChoice.tsx';
import { askForWood, type SceneObject } from '../viewer/things.ts';
import { KnotFacts, type Facts } from './KnotFacts.tsx';
import { KnotUse } from './KnotUse.tsx';
import {
  aroundPost,
  bundleFor,
  lengthened,
  plateFor,
  postFor,
  ringFor,
  roundBundle,
  strandRadius,
  strandsFor,
  towardsPlate,
  type RopeShape,
} from './objects.ts';
import { inLanguage, type LibraryKnot } from './library.ts';
import { fed, fedByBight, laidByBight } from './feeding.ts';
import { boundsOf, hungBelow, partShape, pointAt } from './parts.ts';
import { moving, timelineOf, type Timeline } from './playback.ts';
import { centredOn, fitOf, ropesOf, shownFrame, thingsOf, withThings } from './shape.ts';
import { eased, entryAt, shapeAt, tighteningOf, windowAt } from './tightening.ts';
import { Tying } from './Tying.tsx';
import { usePlayback } from './usePlayback.ts';
import { useTightness } from './useTightness.ts';

interface Props {
  readonly knot: LibraryKnot;
}

type Tab = 'knot' | 'use' | 'maths';

/** The room a name takes above the rope it names, in CSS pixels. */
const NAME_HEIGHT = 44;
const DIAGRAM_LINE = 0.36;
const DIAGRAM_TEXT = 0.62;
/** How far above its part a name is written on the diagram, and the room that takes at the top. */
const NAME_RISE = 1.2;
const NAME_ROOM = 1.4;
/** A knot that the library does not say how to tie. */
const NO_METHOD: Timeline = { start: 0, stops: [] };
const NOTHING: readonly never[] = [];
const NO_THINGS: readonly SceneObject[] = [];
const STILL: Point3 = [0, 0, 0];
/** How far in the view closes on a knot as it is tightened, at most: to this part of the view of it tied. */
const CLOSEST = 0.7;
/** How far a standing part runs on beyond the plate it passes through, in rope diameters. */
const STANDING_BEYOND = 4;

/** How thick a rope of a document is: its radius. */
const radiusOf = (document: KnotDocument, id: string): number =>
  document.components.find((component) => component.id === id)?.radius ?? 0.5;
/** How low the lowest of these ropes comes: the underside of it. */
const lowestOf = (ropes: readonly RopeShape[]): number =>
  ropes.reduce(
    (low, rope) => rope.points.reduce((least, point) => Math.min(least, point[2] - rope.radius), low),
    Infinity,
  );

/** Whether the Jones polynomial of a diagram can be computed: the state sum takes so many crossings at most. */
const computable = (diagram: Diagram): boolean => diagram.crossings.length <= MAX_CROSSINGS_FOR_STATE_SUM;

/**
 * The Jones polynomials of a knot with its ends joined, as far as they can be said: see `joinedAcross`. None
 * for a knot of more crossings than they can be computed for, such as a tie of a doubled rope.
 */
function closuresOf(document: KnotDocument, curves: readonly FrameCurve[], diagram: Diagram): Facts['closures'] {
  // a rope tied round a thing is a knot only round it: with its ends joined, it is taken alone
  if (curves.some((curve) => curve.kind === 'rigid')) {
    const alone = diagramFromGeometry(curves.filter((curve) => curve.kind !== 'rigid'));
    if (alone.issues.length > 0 || !ropeEndsShareOneFace(alone.diagram) || !computable(alone.diagram)) return [];
    return [{ side: 'alone', value: jonesPolynomial(closeOpenComponents(alone.diagram)) }];
  }
  if (document.topology?.closure === 'exterior') {
    // two ropes tied together are joined into one, as the two ends of one cord tied round something are: the
    // start of each to the start of the other, standing part to standing part, and end to end. Each closed on
    // itself, they would be two loops that come apart. Said only where the ends lie so that it can be done
    // outside the knot, without a new crossing, and they are the same ends of the two
    const ropes = document.components.filter((component) => component.kind === 'rope');
    const [one, other] = ropes;
    if (ropes.length === 2 && one && other && curves.length === 2) {
      const same =
        !one.closed &&
        !other.closed &&
        one.ends?.start?.role === other.ends?.start?.role &&
        one.ends?.end?.role === other.ends?.end?.role;
      if (!same) return [];
      const joined = joinComponents(diagram, [{ component: one.id }, { component: other.id, reversed: true }]);
      if (isPlanar(joined)) return computable(joined) ? [{ side: 'together', value: jonesPolynomial(joined) }] : [];
      // or, where their ends lie the other way about, as a carrick bend's do, each rope's end to the other's
      // start: its tail to the other's standing part
      const onward = joinComponents(diagram, [{ component: one.id }, { component: other.id }]);
      return isPlanar(onward) && computable(onward) ? [{ side: 'onward', value: jonesPolynomial(onward) }] : [];
    }
    return computable(diagram) ? [{ side: 'outside', value: jonesPolynomial(closeOpenComponents(diagram)) }] : [];
  }
  const [rope] = curves;
  if (curves.length !== 1 || !rope || rope.closed) return [];
  return (['over', 'under'] as const).flatMap((side) => {
    const { diagram: joined, issues } = diagramFromGeometry([joinedAcross(rope, side)]);
    return issues.length > 0 || !computable(joined) ? [] : [{ side, value: jonesPolynomial(joined) }];
  });
}

/**
 * One knot of the library: in space and as a diagram, part by part, tied step by step, and as the core
 * reads it. The knot is shown tied, with its parts named, until it is played: then the rope is laid as far
 * as its end has come, and the end is what is named.
 */
export function KnotPage({ knot }: Props) {
  const { t, i18n } = useTranslation();
  const { document, entry } = knot;
  const language = i18n.resolvedLanguage ?? 'en';
  const title = inLanguage(entry.names, language);
  const [material, setMaterial] = useRope();
  const [tab, setTab] = useState<Tab>('knot');
  const [pinned, setPinned] = useState<string | null>(null);
  const [pointed, setPointed] = useState<string | null>(null);
  const shown = pointed ?? pinned;
  const [discipline] = useDiscipline();
  // whether the knot is shown tied to what it is tied to in the discipline
  const [placed, setPlaced] = useState(false);

  const frame = shownFrame(document) as Frame;
  const curves = useMemo(() => framePolylines(document, frame), [document, frame]);
  const method = document.construction?.methods[0];
  const timeline = useMemo(() => (method ? timelineOf(method) : NO_METHOD), [method]);
  const { state, setState, speed, setSpeed } = usePlayback(timeline);
  const led = method?.steps[0]?.actor[0];
  const rope = curves.findIndex((curve) => curve.id === led);
  const length = document.components.find((component) => component.id === led)?.length ?? 1;
  // led by its bight, the rope comes in from both its ends at once, and is all in when the bight is at its middle
  const bight = method !== undefined && ledBy(method) === 'bight';
  const whole = bight ? length / 2 : length;
  const tied = !method || rope < 0 || state.position >= whole - 1e-9;

  const tightening = useMemo(() => tighteningOf(document), [document]);
  // drawn tight at the speed the knot is tied at
  const { tight, amount, tighten, loosen, slacken } = useTightness((tightening?.seconds ?? 1.8) / speed);
  // another knot has other parts, and is as it was tied: none of them is chosen yet
  const [opened, setOpened] = useState(knot);
  if (opened !== knot) {
    setOpened(knot);
    setPinned(null);
    setPointed(null);
    setPlaced(false);
    slacken();
  }
  const pulled = tightening !== null && amount > 0;
  // what the knot is tied to, in the discipline: placed where the knot, tied, is against it or round it, and
  // fixed there; as the knot is tightened, it is the rope that moves
  const thing = (discipline ? entry.uses?.[discipline] : undefined)?.object;
  const eyePart = document.parts?.find((part) => part.type === 'eye');
  // what the knot is tied round, if it is tied round something: it is part of the knot, and always shown
  const fixed = useMemo(() => thingsOf(document, curves), [document, curves]);
  // a knot that is, or can be shown, tied to a thing of wood has its wood computed ahead, before it is asked for
  const wooden = thing !== undefined || fixed.length > 0;
  useEffect(() => {
    if (wooden) void askForWood();
  }, [wooden]);
  const ropeRadius = document.components[0]?.radius ?? 0.5;
  const ropeLength = document.components[0]?.length ?? 0;
  const tiedShape = useMemo<RopeShape | null>(() => {
    const [curve] = curves;
    return curve ? { points: curve.points, s: curve.s, radius: ropeRadius } : null;
  }, [curves, ropeRadius]);
  // every rope of the knot as it is tied, each as thick as it is
  const tiedShapes = useMemo<readonly RopeShape[]>(
    () =>
      curves
        .filter((curve) => curve.kind !== 'rigid')
        .map((curve) => ({ points: curve.points, s: curve.s, radius: radiusOf(document, curve.id) })),
    [curves, document],
  );
  const shownWith = useMemo<readonly SceneObject[]>(() => {
    if (!placed || !tiedShape) return NO_THINGS;
    // a binding is shown round what it binds: a furled sail, or a bundle
    if (thing === 'bundle' || thing === 'sail') return [bundleFor(tiedShapes, thing)];
    if (thing === 'plate') return [plateFor(tiedShape)];
    if (thing === 'post' && eyePart) return [postFor(tiedShape, [eyePart.from, eyePart.to])];
    if (thing === 'ring' && eyePart) return [ringFor(tiedShape, [eyePart.from, eyePart.to])];
    return NO_THINGS;
  }, [placed, thing, tiedShape, tiedShapes, eyePart]);
  // shown only when asked for, in the Use tab: a knot tied round a thing is shown round its own, as drawn
  // or, for a knot that joins one rope to the next, the strands of the other rope where its post stands
  const otherRope = useMemo(
    () => (placed && thing === 'rope' && fixed[0] ? strandsFor(fixed[0], ropeRadius) : null),
    [placed, thing, fixed, ropeRadius],
  );
  const objects = useMemo(
    () => (placed && fixed.length > 0 && !otherRope ? fixed : shownWith),
    [placed, fixed, otherRope, shownWith],
  );
  // a knot tied round a thing is framed with the thing's place in the middle, whether it is shown or not
  const centre = fixed[0];
  // each rope that is tightened, as it has come to
  const pulledShapes = useMemo<readonly RopeShape[] | null>(() => {
    if (!tightening || amount <= 0) return null;
    return shapeAt(tightening, eased(amount)).map((points, which) => {
      const long = document.components.find((component) => component.id === tightening.ropes[which])?.length;
      return {
        points,
        s: points.map((_, k) => (k * (long ?? ropeLength)) / (points.length - 1)),
        radius: radiusOf(document, tightening.ropes[which] ?? ''),
      };
    });
  }, [tightening, amount, document, ropeLength]);
  // a knot shown against a thing is a knot of one rope
  const pulledShape = pulledShapes?.[0] ?? null;
  // how far the tightened rope is moved: so that it rests against the plate, or its eye stays round the post
  const moved = useMemo<Point3>(() => {
    // the rope is moved only against a thing it is shown with: round one it is tied round, it is drawn tight
    const [held] = shownWith;
    if (!held || !pulledShape || !tiedShape || !tightening) return STILL;
    // a knot that binds a bundle is drawn down onto it: its lowest rope stays on the bundle's top
    if (held.kind === 'bundle') return [0, 0, lowestOf(tiedShapes) - lowestOf(pulledShapes ?? NOTHING)];
    if (held.kind === 'plate') {
      const entry = entryAt(tightening, eased(amount));
      return towardsPlate(held, tiedShape, tightening.entries[0] ?? 0, pulledShape, entry);
    }
    return eyePart ? aroundPost(tiedShape, pulledShape, [eyePart.from, eyePart.to]) : STILL;
  }, [shownWith, pulledShape, pulledShapes, tiedShape, tiedShapes, tightening, amount, eyePart]);
  // a standing part through a plate runs on beyond it
  const lengthen = shownWith[0]?.kind === 'plate' ? STANDING_BEYOND * 2 * ropeRadius : 0;
  // and the standing part of each rope of a binding goes on round the bundle it binds
  const bundle = shownWith[0]?.kind === 'bundle' ? shownWith[0] : null;
  // a knot that is being tightened, or is tight, is drawn in the shape it has come to; one that is being
  // tied, with its rope fed along the way of the knot from its standing part as its end is led
  const { ropes, bound } = useMemo(() => {
    // how each rope was led round a bundle: what was added before it, and from where along it it is kept
    const bound: ({ before: number; cut: number } | undefined)[] = [];
    const shaped = (curve: FrameCurve, index: number): FrameCurve => {
      let shape: RopeShape = { points: curve.points, s: curve.s, radius: ropeRadius };
      const pulled = pulledShapes?.[tightening?.ropes.indexOf(curve.id) ?? -1];
      if (pulled) {
        const points = pulled.points.map((point): Point3 => [
          point[0] + moved[0],
          point[1] + moved[1],
          point[2] + moved[2],
        ]);
        shape = { ...pulled, points };
      } else if (!tied && index === rope) {
        const laid = bight ? fedByBight(curve, state.position, length) : fed(curve, state.position, length);
        shape = { points: laid.points, s: laid.s, radius: ropeRadius };
      }
      if (lengthen > 0 && index === 0) shape = lengthened(shape, lengthen);
      if (bundle && curve.kind !== 'rigid') {
        const round = roundBundle({ ...shape, radius: radiusOf(document, curve.id) }, bundle);
        bound[index] = { before: round.before, cut: round.cut };
        shape = round;
      }
      return { ...curve, points: shape.points, s: shape.s };
    };
    const own = ropesOf(document, curves.map(shaped), material);
    // the other rope is one rope, doubled or not: its strands in one colour of the rope, the next after the
    // knot's, and as thick as they stand
    const post = fixed[0];
    const other =
      otherRope && post
        ? ropesOf(document, otherRope, material).map((spec) => ({
            ...spec,
            radius: strandRadius(post, ropeRadius),
            index: own.length,
          }))
        : [];
    return { ropes: [...own, ...other], bound };
  }, [
    document,
    curves,
    material,
    tightening,
    pulledShapes,
    moved,
    tied,
    rope,
    state.position,
    length,
    bight,
    lengthen,
    bundle,
    ropeRadius,
    otherRope,
    fixed,
  ]);
  // the rope keeps the margins of the view, and leaves room above it for the names of its parts; as the
  // knot is tightened its ends run out of the view, which closes in on the knot, where it has been moved to
  const fit = useMemo(() => {
    const clear = { ...VIEW_MARGINS, top: VIEW_MARGINS.top + NAME_HEIGHT };
    const tied = centredOn(fitOf(curves, clear, objects), centre);
    if (!tightening || amount <= 0) return tied;
    const window = windowAt(tightening, eased(amount));
    const middle: Point3 = [window.centre[0] + moved[0], window.centre[1] + moved[1], window.centre[2] + moved[2]];
    const close = centredOn(withThings({ ...window, centre: middle, clear }, objects), centre);
    // it closes in on the knot, but not to less than a part of what it takes in as the knot is tied: a small
    // knot on a long rope, as a hitch is, would fill the view
    return {
      ...close,
      width: Math.max(close.width, CLOSEST * tied.width),
      height: Math.max(close.height, CLOSEST * tied.height),
    };
  }, [curves, tightening, amount, objects, moved, centre]);
  // and the light goes up over it, so that strands that lie together are told apart
  const light = useMemo<Point3>(() => {
    const t = eased(amount);
    return [0, 1, 2].map((c) => LIGHT_FROM_THE_SIDE[c]! + (LIGHT_FROM_ABOVE[c]! - LIGHT_FROM_THE_SIDE[c]!) * t) as [
      number,
      number,
      number,
    ];
  }, [amount]);

  const parts = useMemo(
    () =>
      (document.parts ?? []).flatMap((part) => {
        const of = curves.findIndex((curve) => curve.id === part.component);
        const whole = document.components.find((component) => component.id === part.component)?.length;
        return of < 0 || !whole ? [] : [{ rope: of, ...partShape(part, curves[of]!, whole) }];
      }),
    [curves, document],
  );
  const facts = useMemo(() => {
    const { diagram, visits } = diagramFromGeometry(curves);
    // each rope, and each thing, along itself: where one ends and the next begins nothing alternates
    const alternating = diagram.components.every((component) => {
      const passes = strandOf(diagram, component.id).map(([, pass]) => pass);
      return passes.every((pass, i) => i === 0 || pass !== passes[i - 1]);
    });
    return {
      diagram,
      visits,
      alternating,
      writhe: writhe(diagram),
      endsOutside: ropeEndsShareOneFace(diagram),
      // what knot it is with its ends joined: outside the knot, for a document that takes its ends as held
      // there; otherwise, for a rope with an end inside its knot, over the whole knot and under it
      closures: closuresOf(document, curves, diagram),
    };
  }, [curves, document]);
  // the shape is the diagram it claims and keeps the rules of geometry; the steps follow from one another
  const shaped = useMemo(
    () => checkDocument(document).every((issue) => issue.level !== 'error') && checkFrame(document, frame).length === 0,
    [document, frame],
  );
  const told = useMemo(
    () => !method || checkMethod(document, method).every((issue) => issue.level !== 'error'),
    [document, method],
  );

  // a part is a stretch of the rope as it lies when the knot is tied; while the rope is still being fed in,
  // the rope that lies there is further along it by what has not come in yet
  const emphasis = useMemo<Stretch[]>(() => {
    const behind = tied ? 0 : (whole - state.position) / length;
    // and the rope drawn on before its start, beyond a plate, is not part of anything
    const before = lengthen / (length + lengthen);
    const onto = (at: number): number => before + at * (1 - before);
    // nor is the rope that goes on round a bundle: a part is where it lies along the rope as it is drawn then
    const round = (of: number, at: number): number => {
      const led = bound[of];
      const long = document.components.find((component) => component.id === curves[of]?.id)?.length;
      if (!led || !long) return at;
      const along = at * long;
      const drawn = along > led.cut ? led.before + along - led.cut : led.cut > 0 ? (led.before * along) / led.cut : 0;
      return drawn / (led.before + long - led.cut);
    };
    return parts
      .filter((part) => part.id === shown && (part.rope !== rope || part.from + behind < 1))
      .map(({ rope: of, from, to }) =>
        of === rope
          ? { rope: of, from: round(of, onto(from + behind)), to: round(of, onto(Math.min(to + behind, 1))) }
          : { rope: of, from: round(of, from), to: round(of, to) },
      );
  }, [parts, shown, tied, rope, state.position, length, whole, lengthen, bound, document, curves]);
  const marked = useMemo(() => parts.filter((part) => part.id === shown).map((part) => part.points), [parts, shown]);
  const partNames = useMemo(() => {
    // two diameters apart, two names would run into each other
    const below = hungBelow(
      parts.map((part) => part.anchor),
      4 * ropeRadius,
    );
    return parts.map((part, i) => ({
      id: part.id,
      text: inLanguage(entry.parts[part.id], language) || part.id,
      at: part.anchor,
      marked: part.id === shown,
      below: below[i] ?? false,
    }));
  }, [parts, shown, entry, language, ropeRadius]);
  // while the knot is tied step by step, what is named is the end that is led, or the bight, between its two
  // stretches
  const end = useMemo(() => {
    const curve = curves[Math.max(rope, 0)]!;
    const lead = pointAt(curve, state.position);
    if (!bight) return [{ id: 'end', text: t('knot.tying.end'), at: lead, marked: true }];
    const other = pointAt(curve, length - state.position);
    const at: Point3 = [(lead[0] + other[0]) / 2, (lead[1] + other[1]) / 2, (lead[2] + other[2]) / 2];
    return [{ id: 'end', text: t('knot.tying.bight'), at, marked: true }];
  }, [curves, rope, state.position, bight, length, t]);
  // while the knot is tied, a part of the rope is named once the rope has been laid as far as its end
  const laidParts = useMemo(
    () =>
      new Set(
        parts
          .filter((part) => tied || part.rope !== rope || part.to * length <= state.position + 1e-6)
          .map((part) => part.id),
      ),
    [parts, tied, rope, length, state.position],
  );
  const laidNames = useMemo(
    () => [...partNames.filter((name) => laidParts.has(name.id)), ...end],
    [partNames, laidParts, end],
  );
  // on the diagram a name sits above its part; the name of an end of the rope is written outward from
  // where that end leaves the knot, so that it does not run over the knot, and the drawing makes room for it
  const drawing = useMemo(() => {
    // framed by the rope: a post it is tied round runs on beyond the drawing
    const [minX, minY, maxX, maxY] = boundsOf(
      curves.filter((curve) => curve.kind !== 'rigid'),
      1.6,
    );
    let room = 0;
    const placed = partNames.map(({ at, ...rest }, i) => {
      const { inner, outer } = parts[i]!;
      // a name hung under the rope on the view is written under it on the diagram too
      const rise = rest.below ? -NAME_RISE - DIAGRAM_TEXT : NAME_RISE;
      if (!inner || !outer || inner[0] === outer[0]) return { ...rest, at: [at[0], at[1] + rise] as const };
      const leftward = outer[0] < inner[0];
      const width = rest.text.length * DIAGRAM_TEXT * 0.56 + 0.5;
      room = Math.max(room, leftward ? minX - (inner[0] - width) : inner[0] + width - maxX);
      return {
        ...rest,
        at: [inner[0], inner[1] + rise] as const,
        anchor: leftward ? ('end' as const) : ('start' as const),
      };
    });
    // a name that would be written over one before it goes under the rope instead
    const boxes: (readonly [number, number, number, number])[] = [];
    const names = placed.map((name) => {
      const width = name.text.length * DIAGRAM_TEXT * 0.56;
      const left =
        'anchor' in name ? (name.anchor === 'end' ? name.at[0] - width : name.at[0]) : name.at[0] - width / 2;
      const box = (y: number) => [left, y - 0.3 * DIAGRAM_TEXT, left + width, y + 0.8 * DIAGRAM_TEXT] as const;
      const hits = (b: readonly [number, number, number, number]): boolean =>
        boxes.some(([l, d, r, u]) => b[0] < r && b[2] > l && b[1] < u && b[3] > d);
      let at = name.at;
      if (hits(box(at[1]))) at = [at[0], at[1] - 2 * NAME_RISE - DIAGRAM_TEXT];
      boxes.push(box(at[1]));
      return { ...name, at };
    });
    // the same room on both sides, so that the knot stays in the middle as it is in the 3D view
    return { bounds: [minX - room, minY, maxX + room, maxY + NAME_ROOM] as const, names };
  }, [curves, partNames, parts]);
  // the diagram of the rope as far as it is laid: the crossings made so far
  // and the post a knot is tied round is drawn on it only when it is shown
  const laid = useMemo(() => {
    const alone = curves.filter((curve) => curve.kind !== 'rigid');
    const drawn = !placed ? alone : otherRope ? [...alone, ...otherRope] : curves;
    if (tied && drawn.length === curves.length) {
      return { curves, visits: facts.visits, crossings: facts.diagram.crossings.length };
    }
    const cut = drawn.map((curve, index) =>
      !tied && index === rope
        ? bight
          ? laidByBight(curve, state.position, length)
          : cutCurve(curve, state.position)
        : curve,
    );
    const { diagram, visits } = diagramFromGeometry(cut);
    return { curves: cut, visits, crossings: diagram.crossings.length };
  }, [placed, otherRope, tied, curves, facts, rope, state.position, bight, length]);

  return (
    <section className="lab" aria-labelledby="knot-title">
      <div className="lab__stage">
        <RopeView
          ropes={ropes}
          moving={(tightening !== null && amount > 0 && amount < 1) || moving(state)}
          label={t(tied ? 'knot.view' : 'knot.tying.view', { name: title })}
          title={<h1 id="knot-title">{title}</h1>}
          corner={<RopeSelect value={material} onChange={setMaterial} />}
          fit={fit}
          subject={document}
          objects={objects}
          light={light}
          emphasis={pulled ? NOTHING : emphasis}
          names={pulled ? NOTHING : tied ? partNames : laidNames}
          diagram={
            <Diagram2D
              curves={laid.curves}
              visits={laid.visits}
              colours={curves.map((_, index) => ropeColour(material, index))}
              label={t('lab.diagram.label', { count: laid.crossings })}
              bounds={drawing.bounds}
              line={DIAGRAM_LINE}
              text={DIAGRAM_TEXT}
              marked={tied ? marked : NOTHING}
              names={drawing.names.filter((name) => laidParts.has(name.id))}
            />
          }
        />
      </div>

      <div
        className="lab__facts panel"
        data-testid="panel"
        data-checked={shaped && told ? 'ok' : 'failed'}
        data-tightened={Math.round(amount * 100) / 100}
      >
        <Tabs
          name="knot"
          label={t('knot.tabs.label')}
          tabs={[
            { id: 'knot', label: t('knot.tabs.knot') },
            { id: 'use', label: t('knot.tabs.use') },
            { id: 'maths', label: t('knot.tabs.maths') },
          ]}
          selected={tab}
          onSelect={setTab}
        />
        {tab === 'knot' ? (
          <div className="panel__live" {...tabPanel('knot', 'knot')}>
            <h2 id="knot-parts">
              {t('knot.parts.title', { count: curves.filter((curve) => curve.kind !== 'rigid').length })}
            </h2>
            <ul className="parts" aria-labelledby="knot-parts" data-testid="parts">
              {partNames.map((part) => (
                <li key={part.id}>
                  <button
                    type="button"
                    aria-pressed={pinned === part.id}
                    onClick={() => {
                      slacken();
                      setPinned(pinned === part.id ? null : part.id);
                    }}
                    onPointerEnter={() => setPointed(part.id)}
                    onPointerLeave={() => setPointed(null)}
                    onFocus={() => setPointed(part.id)}
                    onBlur={() => setPointed(null)}
                  >
                    {part.text}
                  </button>
                </li>
              ))}
            </ul>
            {method && (
              <Tying
                method={method}
                texts={entry.methods?.[method.id]}
                timeline={timeline}
                length={whole}
                state={state}
                setState={setState}
                speed={speed}
                setSpeed={setSpeed}
                {...(tightening ? { tightening: { tight, tighten, loosen, slacken } } : {})}
              />
            )}
          </div>
        ) : tab === 'use' ? (
          <div className="panel__live" {...tabPanel('knot', 'use')}>
            <KnotUse entry={entry} discipline={discipline} shown={placed} onShow={setPlaced} />
          </div>
        ) : (
          <div className="panel__live" {...tabPanel('knot', 'maths')}>
            <KnotFacts facts={facts} material={material} />
          </div>
        )}
        {!(shaped && told) && (
          <p className="verdict" role="alert" data-testid="verdict">
            {t(shaped ? 'knot.tying.unsound' : 'knot.facts.unsound')}
          </p>
        )}
      </div>
    </section>
  );
}
