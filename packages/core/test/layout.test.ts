/**
 * Laying out a knot from its drawing. Every knot of the library is made again from its drawing here, and
 * must come out as the file the library holds: the files are what the tools write.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  checkDocument,
  checkFrame,
  checkMethod,
  closeOpenComponents,
  documentDiagram,
  framePolylines,
  isPlanar,
  joinComponents,
  jonesPolynomial,
  layOut,
  strandOf,
  tighteningFrames,
  type KnotDocument,
  type Point3,
  type Layout,
} from '../src/index.ts';

const library = new URL('../../../content/knots/', import.meta.url);
const read = (path: string): unknown => JSON.parse(readFileSync(new URL(path, library), 'utf8'));
const drawn = readdirSync(library, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(new URL(`${entry.name}/layout.json`, library)))
  .map((entry) => entry.name);

describe('the knots of the library', () => {
  it('all have a drawing', () => {
    const folders = readdirSync(library, { withFileTypes: true }).filter((entry) => entry.isDirectory());
    expect(drawn).toEqual(folders.map((folder) => folder.name));
  });

  it.each(drawn)(
    '%s is the document its drawing makes, and tightens as its file says',
    (id) => {
      const held = read(`${id}/knot.json`) as KnotDocument;
      const layout = read(`${id}/layout.json`) as Layout;
      const made = layOut(layout);
      expect(made.id).toBe(id);
      expect(made.components).toEqual(held.components);
      expect(made.parts).toEqual(held.parts);
      expect(made.topology).toEqual(held.topology);
      expect(made.construction).toEqual(held.construction);
      expect(made.geometry?.frames[0]).toEqual(held.geometry?.frames[0]);

      const [first] = made.geometry?.frames ?? [];
      if (!first) throw new Error('a drawing makes a frame');
      if (layout.tightening === false) {
        expect(held.geometry?.tightening).toBeUndefined();
        expect(held.geometry?.frames).toHaveLength(1);
        return;
      }
      const tightening = tighteningFrames(made, first, layout.tightening);
      expect(held.geometry?.tightening).toEqual([first.id, ...tightening.map((frame) => frame.id)]);
      for (const frame of tightening) {
        const other = held.geometry?.frames.find((candidate) => candidate.id === frame.id);
        expect(other?.realises).toBe(frame.realises);
        // every rope of the knot, where it is of several
        const ropes = made.components.filter((component) => component.kind === 'rope');
        expect(ropes.length).toBeGreaterThan(0);
        for (const rope of ropes) {
          const [mine, theirs] = [frame.curves[rope.id]?.points ?? [], other?.curves[rope.id]?.points ?? []];
          expect(mine.length).toBeGreaterThan(1);
          expect(theirs).toHaveLength(mine.length);
          mine.forEach((point, i) => {
            for (let c = 0; c < 4; c++) expect(theirs[i]?.[c]).toBeCloseTo(point[c] as number, 2);
          });
        }
      }
    },
    // a knot tied in a bight is drawn tight as a flat pair, which takes long; a tie round a column, its ends
    // drawn until its rope gives no more, the longest
    480_000,
  );
});

describe('the bowline of the library', () => {
  const bowline = read('bowline/knot.json') as KnotDocument;

  it('makes no claim about the knot its rope would be with its ends joined: its tail is inside its eye', () => {
    expect(bowline.topology?.closure).toBeUndefined();
    expect((read('figure-eight/knot.json') as KnotDocument).topology?.closure).toBe('exterior');
    // and a document that did claim it would be refused
    const claimed = { ...bowline, topology: { ...bowline.topology!, closure: 'exterior' } };
    expect(checkDocument(claimed).map((issue) => issue.rule)).toEqual(['T5']);
    expect(checkDocument(bowline)).toEqual([]);
  });

  it('keeps its eye open when it is tightened, and draws the knot round it tight', () => {
    const frames = bowline.geometry?.frames ?? [];
    const [dressed, tight] = [frames[0], frames.find((frame) => frame.id === 'tight')];
    const eye = bowline.parts?.find((part) => part.type === 'eye');
    if (!dressed || !tight || !eye) throw new Error('the bowline has its shapes and its eye');
    const across = (frame: typeof dressed): number => {
      const [curve] = framePolylines(bowline, frame);
      const inEye = (curve?.points ?? []).filter(
        (_, i) => (curve?.s[i] ?? 0) > eye.from && (curve?.s[i] ?? 0) < eye.to,
      );
      const ys = inEye.map((point) => point[1]);
      return Math.max(...ys) - Math.min(...ys);
    };
    // the eye is as wide tight as it was tied, near enough
    expect(across(tight) / across(dressed)).toBeGreaterThan(0.8);
    // while the knot itself gives rope: the two ends are further apart
    const span = (frame: typeof dressed): number => {
      const points = frame.curves['rope']?.points ?? [];
      return Math.abs((points.at(-1)?.[0] ?? 0) - (points[0]?.[0] ?? 0));
    };
    expect(span(tight)).toBeGreaterThan(span(dressed) + 5);
  });
});

describe('the single column tie of the library', () => {
  const tie = read('single-column-tie/knot.json') as KnotDocument;

  it('draws only its knot tight: its turns stay round the column, its standing part is drawn down, its bight up', () => {
    const frames = tie.geometry?.frames ?? [];
    const [tied, tight] = [frames[0], frames.find((frame) => frame.id === 'tight')];
    const turns = tie.parts?.find((part) => part.type === 'turn');
    if (!tied || !tight || !turns) throw new Error('the tie has its shapes and its turns');
    const [before, after] = [tied, tight].map((frame) => framePolylines(tie, frame).find((c) => c.id === 'rope'));
    if (!before || !after) throw new Error('the tie has its rope');
    // every point of the turns, short of where they begin and end, is where a point of the rope still is
    let moved = 0;
    before.points.forEach((point, i) => {
      if ((before.s[i] as number) < turns.from + 3 || (before.s[i] as number) > turns.to - 3) return;
      const nearest = Math.min(...after.points.map((other) => Math.hypot(...point.map((x, c) => x - other[c]!))));
      moved = Math.max(moved, nearest);
    });
    expect(moved).toBeLessThan(0.15);
    // the ends of the rope, its standing part, are drawn down, and its middle, the bight, up
    const at = (curve: typeof before, s: number): Point3 =>
      curve.points[curve.s.findIndex((each) => each >= s)] as Point3;
    const half = (before.s.at(-1) as number) / 2;
    expect(at(after, 0)[1]).toBeLessThan(at(before, 0)[1] - 2);
    expect((after.points.at(-1) as Point3)[1]).toBeLessThan((before.points.at(-1) as Point3)[1] - 2);
    expect(at(after, half)[1]).toBeGreaterThan(at(before, half)[1] + 3);
  });

  it('keeps each strand of its pair on the side of the other it was tied on, as it begins to be drawn tight', () => {
    const frames = tie.geometry?.frames ?? [];
    const [tied, first] = [frames[0], frames[1]];
    if (!tied || !first) throw new Error('the tie has its shapes');
    const [before, after] = [tied, first].map((frame) => framePolylines(tie, frame).find((c) => c.id === 'rope'));
    if (!before || !after) throw new Error('the tie has its rope');
    const whole = before.s.at(-1) as number;
    // the way from a place of the first strand to its fellow on the second, beside it
    const across = (curve: typeof before, s: number): Point3 => {
      const from = curve.points[curve.s.findIndex((each) => each >= s)] as Point3;
      let [least, to] = [Infinity, from];
      curve.points.forEach((point, i) => {
        if (Math.abs((curve.s[i] as number) - (whole - s)) > 8) return;
        const apart = Math.hypot(...point.map((x, c) => x - from[c]!));
        if (apart < least) [least, to] = [apart, point];
      });
      return [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    };
    // along its bight, from the turns to its knot: the pair lies as it did, and has not turned over
    for (let s = 76; s <= 100; s += 2) {
      const [was, now] = [across(before, s), across(after, s)];
      expect(was[0] * now[0] + was[1] * now[1] + was[2] * now[2], `at ${s}`).toBeGreaterThan(0.4);
    }
  });

  it('lays the same strand of its pair on the outside of its knot where it comes down and where its end goes up', () => {
    const frames = tie.geometry?.frames ?? [];
    const curves = frames.map((frame) => framePolylines(tie, frame).find((c) => c.id === 'rope'));
    const tied = curves[0];
    if (!tied || curves.length < 3) throw new Error('the tie has its shapes');
    const at = (curve: typeof tied, s: number): Point3 =>
      curve.points[curve.s.findIndex((each) => each >= s)] as Point3;
    const half = (tied.s.at(-1) as number) / 2;
    // as it is tied, where the bight comes down in front of its standing part: the first strand is the further
    // from the column, a diameter to the left of the second
    const down = tied.points.findIndex((point, i) => (tied.s[i] as number) > 95 && point[1] < -1);
    const first = tied.points[down] as Point3;
    const fellow = tied.points
      .filter((point, i) => (tied.s[i] as number) > half && Math.abs(point[1] - first[1]) < 0.2 && point[2] > 0.5)
      .sort((a, b) => Math.abs(a[0] - first[0]) - Math.abs(b[0] - first[0]))[0];
    if (!fellow) throw new Error('the second strand comes down beside the first');
    expect(fellow[0] - first[0]).toBeGreaterThan(0.8);
    expect(fellow[0] - first[0]).toBeLessThan(1.2);
    // in every shape, tied to tight, the end of the bight goes up with the first strand on that same side
    curves.forEach((curve, k) => {
      if (!curve) throw new Error('the tie has its rope');
      for (const back of [6, 8, 10]) {
        expect(
          at(curve, half + back)[0] - at(curve, half - back)[0],
          `shape ${k}, ${back} from the tip`,
        ).toBeGreaterThan(0.6);
      }
    });
  });
});

describe('the overhand loop of the library', () => {
  const knot = read('overhand-loop/knot.json') as KnotDocument;
  const diagram = documentDiagram(knot);
  if (!diagram) throw new Error('the overhand loop has a diagram');
  const [rope] = knot.components;
  const eye = knot.parts?.find((part) => part.type === 'eye');
  if (!rope || !eye) throw new Error('it is a rope with an eye at its bight');
  const curvesOf = (id: string) => {
    const frame = knot.geometry?.frames.find((each) => each.id === id);
    if (!frame) throw new Error(`it has a frame "${id}"`);
    return framePolylines(knot, frame);
  };

  it('is an overhand knot of a doubled rope: each crossing of one rope is four of two, passing alike', () => {
    expect(diagram.crossings).toHaveLength(12);
    // both strands pass each crossing of the overhand knot the same way: over, under, over; then under, over, under
    const passes = strandOf(diagram, rope.id)
      .map(([, pass]) => pass)
      .join('');
    expect(passes).toBe('oouuoouuoouuuuoouuoouuoo');
    // its bight is the middle of the rope, in its eye
    expect(eye.from).toBeLessThan((rope.length as number) / 2);
    expect(eye.to).toBeGreaterThan((rope.length as number) / 2);
    expect(checkDocument(knot).filter((issue) => issue.level === 'error')).toEqual([]);
  });

  it('lies combed: each strand beside the other all the way, from the ends of the rope to the eye, tied and tight', () => {
    for (const id of ['dressed', 'tight']) {
      const [curve] = curvesOf(id);
      if (!curve) throw new Error('it has its rope');
      const first = curve.points.filter((_, i) => (curve.s[i] as number) < eye.from);
      const second = curve.points.filter((_, i) => (curve.s[i] as number) > eye.to);
      for (const point of first) {
        const nearest = Math.min(...second.map((other) => Math.hypot(...point.map((x, c) => x - other[c]!))));
        // as far apart as two ropes side by side, and no further
        expect(nearest, id).toBeLessThan(1.1);
      }
      // and both ends of the rope come out of the knot together
      const [start, end] = [curve.points[0] as Point3, curve.points.at(-1) as Point3];
      expect(Math.hypot(start[0] - end[0], start[1] - end[1]), id).toBeLessThan(1.1);
    }
  });

  it('is not knotted with its ends joined: the doubled rope bounds a strip', () => {
    expect(knot.topology?.closure).toBe('exterior');
    expect(jonesPolynomial(closeOpenComponents(diagram))).toEqual({ '0': 1 });
  });

  it('is tied with the bight, the rope laid from both its ends at once, and drawn tight with its eye kept', () => {
    const [method] = knot.construction?.methods ?? [];
    if (!method) throw new Error('it says how it is tied');
    expect(checkMethod(knot, method).filter((issue) => issue.level === 'error')).toEqual([]);
    expect(method.steps.map((step) => step.actor)).toEqual([
      [rope.id, 'bight'],
      [rope.id, 'bight'],
    ]);
    // round and under the doubled standing part, then through the loop: over it, and out under the far side
    expect(method.steps.map((step) => step.passes)).toEqual([
      ['under', 'under'],
      ['over', 'over', 'under', 'under'],
    ]);
    for (const frame of knot.geometry?.frames ?? []) {
      expect(checkFrame(knot, frame).filter((issue) => issue.level === 'error')).toEqual([]);
    }
    expect(knot.geometry?.frames.at(-1)?.realises).toBe('topology');
    // the eye keeps its size as the knot is drawn tight round it
    const across = (id: string): number => {
      const [curve] = curvesOf(id);
      const inEye = (curve?.points ?? []).filter((_, i) => {
        const s = curve?.s[i] as number;
        return s > eye.from + 1 && s < eye.to - 1;
      });
      return Math.max(...inEye.map((point) => point[1])) - Math.min(...inEye.map((point) => point[1]));
    };
    expect(across('tight')).toBeGreaterThan(0.8 * across('dressed'));
  });
});

describe('the reef knot of the library', () => {
  const reef = read('reef-knot/knot.json') as KnotDocument;
  const diagram = documentDiagram(reef);
  if (!diagram) throw new Error('the reef knot has a diagram');
  const curvesOf = (id: string) => {
    const frame = reef.geometry?.frames.find((each) => each.id === id);
    if (!frame) throw new Error(`the reef knot has a frame "${id}"`);
    return framePolylines(reef, frame);
  };

  it('is two ropes that cross each other six times, and neither itself', () => {
    expect(reef.components.map(({ id, kind, closed }) => [id, kind, closed])).toEqual([
      ['left', 'rope', false],
      ['right', 'rope', false],
    ]);
    expect(diagram.crossings).toHaveLength(6);
    const [left, right] = [strandOf(diagram, 'left'), strandOf(diagram, 'right')];
    expect(left.map(([, pass]) => pass).join('')).toBe('uouuou');
    expect(right.map(([, pass]) => pass).join('')).toBe('ouoouo');
    expect(new Set(left.map(([crossing]) => crossing))).toEqual(new Set(right.map(([crossing]) => crossing)));
    expect(checkDocument(reef).filter((issue) => issue.level === 'error')).toEqual([]);
  });

  it('is a reef knot, not a granny: its ropes joined into one, standing part to standing part and tail to tail, are the square knot', () => {
    const joined = joinComponents(diagram, [{ component: 'left' }, { component: 'right', reversed: true }]);
    expect(isPlanar(joined)).toBe(true);
    // the product of the polynomials of the two trefoils, one the mirror image of the other; a granny knot's
    // is the square of one of them, and is not its own mirror image
    expect(jonesPolynomial(joined)).toEqual({ '-3': -1, '-2': 1, '-1': -1, '0': 3, '1': -1, '2': 1, '3': -1 });
  });

  it('is tied with the end of one rope, led round the bight of the other, which lies from the beginning', () => {
    const [method] = reef.construction?.methods ?? [];
    if (!method) throw new Error('the reef knot says how it is tied');
    expect(checkMethod(reef, method).filter((issue) => issue.level === 'error')).toEqual([]);
    expect(method.steps.map((step) => step.actor)).toEqual([
      ['left', 'end'],
      ['left', 'end'],
      ['left', 'end'],
    ]);
    // up through the bight, round behind both its legs, and back down through it
    expect(method.steps.map((step) => step.passes)).toEqual([
      ['under', 'over'],
      ['under', 'under'],
      ['over', 'under'],
    ]);
    // the other rope has met every crossing the end has made so far, all the way: it is whole
    expect(method.steps.map((step) => step.result.strands['right']?.length)).toEqual([2, 4, 6]);
  });

  it('is drawn tight by its four ends, each bight closed round the two legs of the other', () => {
    const ids = reef.geometry?.tightening ?? [];
    expect(ids.at(-1)).toBe('tight');
    for (const frame of reef.geometry?.frames ?? []) {
      expect(checkFrame(reef, frame).filter((issue) => issue.level === 'error')).toEqual([]);
    }
    const [tied, tight] = [curvesOf('dressed'), curvesOf('tight')];
    const across = (curves: typeof tied, c: 0 | 1): number => {
      const all = curves.flatMap((curve) => curve.points.filter((point) => Math.abs(point[0]) < 6));
      return Math.max(...all.map((point) => point[c])) - Math.min(...all.map((point) => point[c]));
    };
    const reach = (curves: typeof tied, which: number, c: 0 | 1): [number, number] => {
      const all = (curves[which]?.points ?? []).map((point) => point[c]);
      return [Math.min(...all), Math.max(...all)];
    };
    // each bight, which reached far past the middle of the knot, is drawn up against the other
    expect(reach(tied, 0, 0)[1]).toBeGreaterThan(4);
    expect(reach(tight, 0, 0)[1]).toBeLessThan(1.6);
    expect(reach(tight, 1, 0)[0]).toBeGreaterThan(-1.6);
    // and round two ropes side by side: from the middle of the rope at its top to the middle at its bottom, two
    // diameters and what it is pressed lets it come nearer
    expect(across(tight, 1)).toBeLessThan(2.9);
    expect(across(tight, 1)).toBeGreaterThan(2.4);
    // what the knot gives up runs out into all four ends: none is drawn into the knot
    for (const which of [0, 1]) {
      const [was, now] = [tied[which]?.points ?? [], tight[which]?.points ?? []];
      for (const end of [0, -1]) {
        expect(Math.abs(now.at(end)?.[0] ?? 0)).toBeGreaterThan(Math.abs(was.at(end)?.[0] ?? 0) + 2);
        // and they lie level, as they were tied
        expect(Math.abs(now.at(end)?.[2] ?? 1)).toBeLessThan(0.15);
      }
    }
    // tight, it is the diagram it was tied in
    const frame = reef.geometry?.frames.find((each) => each.id === 'tight');
    expect(frame?.realises).toBe('topology');
  });
});

/** A knot of the library of two ropes, `left` and `right`, its diagram and the curves of one of its frames. */
function twoRopes(id: string) {
  const document = read(`${id}/knot.json`) as KnotDocument;
  const diagram = documentDiagram(document);
  if (!diagram) throw new Error(`the ${id} has a diagram`);
  const curvesOf = (frame: string) => {
    const found = document.geometry?.frames.find((each) => each.id === frame);
    if (!found) throw new Error(`the ${id} has a frame "${frame}"`);
    return framePolylines(document, found);
  };
  const passes = (rope: string): string =>
    strandOf(diagram, rope)
      .map(([, pass]) => pass[0])
      .join('');
  return { document, diagram, curvesOf, passes };
}

describe('the sheet bend of the library', () => {
  const { document: sheet, diagram, curvesOf, passes } = twoRopes('sheet-bend');

  it('is a bight of the thicker rope, and the end of the thinner one round it, which crosses itself once', () => {
    expect(sheet.components.map(({ id, kind, closed, radius }) => [id, kind, closed, radius])).toEqual([
      ['left', 'rope', false, 0.4],
      ['right', 'rope', false, 0.55],
    ]);
    expect(diagram.crossings).toHaveLength(7);
    // under the round of the bight, over itself, over its short leg, under both legs, over its long leg, under
    // itself, over the short leg
    expect(passes('left')).toBe('uoouuouo');
    expect(passes('right')).toBe('ououuo');
    expect(checkDocument(sheet).filter((issue) => issue.level === 'error')).toEqual([]);
  });

  it('has both its short ends on one side of the knot', () => {
    const [left, right] = curvesOf('dressed');
    // the standing parts run along the middle of the knot; the two tails come out below them
    expect(left?.points.at(-1)?.[1]).toBeLessThan(-1);
    expect(right?.points.at(-1)?.[1]).toBeLessThan(-1);
    expect(right?.points[0]?.[1]).toBeGreaterThan(1);
  });

  it('joined into one rope, standing part to standing part and tail to tail, is a knot the tables give', () => {
    const joined = joinComponents(diagram, [{ component: 'left' }, { component: 'right', reversed: true }]);
    expect(isPlanar(joined)).toBe(true);
    // the polynomial of the knot 6₂, mirrored
    expect(jonesPolynomial(joined)).toEqual({ '-5': 1, '-4': -2, '-3': 2, '-2': -2, '-1': 2, '0': -1, '1': 1 });
  });

  it('is tied with the end of the thinner rope, led round the bight, which lies from the beginning', () => {
    const [method] = sheet.construction?.methods ?? [];
    if (!method) throw new Error('the sheet bend says how it is tied');
    expect(checkMethod(sheet, method).filter((issue) => issue.level === 'error')).toEqual([]);
    expect(method.steps.map((step) => step.actor)).toEqual([
      ['left', 'end'],
      ['left', 'end'],
      ['left', 'end'],
    ]);
    // up through the bight, round behind both its legs, and back over it and under itself
    expect(method.steps.map((step) => step.passes)).toEqual([
      ['under', 'over'],
      ['under', 'under'],
      ['over', 'under', 'over'],
    ]);
    expect(method.steps.map((step) => step.result.strands['right']?.length)).toEqual([2, 4, 6]);
  });

  it('is drawn tight by its standing parts: its short ends are not drawn', () => {
    for (const frame of sheet.geometry?.frames ?? []) {
      expect(checkFrame(sheet, frame).filter((issue) => issue.level === 'error')).toEqual([]);
    }
    const [tied, tight] = [curvesOf('dressed'), curvesOf('tight')];
    for (const which of [0, 1]) {
      const [was, now] = [tied[which]?.points ?? [], tight[which]?.points ?? []];
      expect(Math.abs(now[0]?.[0] ?? 0)).toBeGreaterThan(Math.abs(was[0]?.[0] ?? 0) + 8);
      expect(Math.abs(now.at(-1)?.[0] ?? 0)).toBeLessThanOrEqual(Math.abs(was.at(-1)?.[0] ?? 0));
    }
    expect(sheet.geometry?.frames.find((each) => each.id === 'tight')?.realises).toBe('topology');
  });
});

describe('the carrick bend of the library', () => {
  const { document: carrick, diagram, curvesOf, passes } = twoRopes('carrick-bend');

  it('is two loops, each crossing itself inside the other, over and under all the way', () => {
    expect(carrick.components.map(({ id, kind, closed }) => [id, kind, closed])).toEqual([
      ['left', 'rope', false],
      ['right', 'rope', false],
    ]);
    expect(diagram.crossings).toHaveLength(8);
    expect(passes('left')).toBe('uouououo');
    expect(passes('right')).toBe('uouououo');
    expect(checkDocument(carrick).filter((issue) => issue.level === 'error')).toEqual([]);
  });

  it('has its short ends across the knot from each other: joined standing part to standing part, it would cross itself', () => {
    const together = joinComponents(diagram, [{ component: 'left' }, { component: 'right', reversed: true }]);
    expect(isPlanar(together)).toBe(false);
    // joined the tail of each to the standing part of the other, it is the knot 8₁₈, as a carrick mat is
    const onward = joinComponents(diagram, [{ component: 'left' }, { component: 'right' }]);
    expect(isPlanar(onward)).toBe(true);
    expect(jonesPolynomial(onward)).toEqual({
      '-4': 1,
      '-3': -4,
      '-2': 6,
      '-1': -7,
      '0': 9,
      '1': -7,
      '2': 6,
      '3': -4,
      '4': 1,
    });
  });

  it('is tied with the end of one rope, led round the loop of the other, which lies from the beginning', () => {
    const [method] = carrick.construction?.methods ?? [];
    if (!method) throw new Error('the carrick bend says how it is tied');
    expect(checkMethod(carrick, method).filter((issue) => issue.level === 'error')).toEqual([]);
    expect(method.steps.map((step) => step.actor[0])).toEqual(['left', 'left', 'left']);
    expect(method.steps.map((step) => step.passes)).toEqual([
      ['under', 'under'],
      ['over', 'under'],
      ['over', 'under', 'over'],
    ]);
    // the loop has met itself from the beginning, and every crossing the end makes with it
    expect(method.steps.map((step) => step.result.strands['right']?.length)).toEqual([4, 6, 8]);
  });

  it('is drawn tight by its four ends, and stays flat', () => {
    for (const frame of carrick.geometry?.frames ?? []) {
      expect(checkFrame(carrick, frame).filter((issue) => issue.level === 'error')).toEqual([]);
    }
    const [tied, tight] = [curvesOf('dressed'), curvesOf('tight')];
    for (const which of [0, 1]) {
      const [was, now] = [tied[which]?.points ?? [], tight[which]?.points ?? []];
      for (const end of [0, -1]) {
        expect(Math.abs(now.at(end)?.[0] ?? 0)).toBeGreaterThan(Math.abs(was.at(end)?.[0] ?? 0) + 2);
      }
    }
    // where each rope is near the other: the knot, which is no deeper than one rope over another
    const knot = tight.flatMap((rope, which) =>
      rope.points.filter((point) =>
        (tight[1 - which]?.points ?? []).some((other) => Math.hypot(...point.map((x, c) => x - other[c]!)) < 1.3),
      ),
    );
    const extent = (c: number): number =>
      Math.max(...knot.map((point) => point[c]!)) - Math.min(...knot.map((point) => point[c]!));
    expect(extent(2)).toBeLessThan(1.6);
    expect(extent(0)).toBeGreaterThan(2 * extent(2));
    expect(carrick.geometry?.frames.find((each) => each.id === 'tight')?.realises).toBe('topology');
  });
});

describe('the granny knot of the library', () => {
  const { document: granny, diagram, curvesOf, passes } = twoRopes('granny-knot');

  it('is the two hooked bights of a reef knot, each rope over and under in turn all the way', () => {
    expect(granny.components.map(({ id, kind, closed }) => [id, kind, closed])).toEqual([
      ['left', 'rope', false],
      ['right', 'rope', false],
    ]);
    expect(diagram.crossings).toHaveLength(6);
    // the reef knot's ropes pass 'uouuou' and 'ouoouo': the second half of each is the other way
    expect(passes('left')).toBe('uououo');
    expect(passes('right')).toBe('uououo');
    expect(checkDocument(granny).filter((issue) => issue.level === 'error')).toEqual([]);
  });

  it('has each end across the knot from its own standing part: the right rope is the left one turned half round', () => {
    const [left, right] = curvesOf('dressed');
    const [from, to] = [left?.points[0] as Point3, left?.points.at(-1) as Point3];
    // the left rope comes in below and goes out above; the right one comes in above and goes out below
    expect(from[1]).toBeLessThan(-0.5);
    expect(to[1]).toBeGreaterThan(0.5);
    expect(right?.points[0]?.[0]).toBeCloseTo(-from[0], 6);
    expect(right?.points[0]?.[1]).toBeCloseTo(-from[1], 6);
    expect(right?.points.at(-1)?.[1]).toBeCloseTo(-to[1], 6);
  });

  it('is a granny knot, not a reef: its ropes joined into one are two trefoils of the same hand', () => {
    // standing part to standing part, the joins would cross: its standing parts lie across the knot from each other
    const together = joinComponents(diagram, [{ component: 'left' }, { component: 'right', reversed: true }]);
    expect(isPlanar(together)).toBe(false);
    // each tail to the other standing part, it is the granny knot of the tables: its polynomial is the square of
    // the trefoil's, t + t³ − t⁴, and is not its own mirror image, as the square knot's is
    const onward = joinComponents(diagram, [{ component: 'left' }, { component: 'right' }]);
    expect(isPlanar(onward)).toBe(true);
    const jones = jonesPolynomial(onward);
    expect(jones).toEqual({ '2': 1, '4': 2, '5': -2, '6': 1, '7': -2, '8': 1 });
    const trefoil: Record<number, number> = { 1: 1, 3: 1, 4: -1 };
    const squared: Record<string, number> = {};
    for (const [a, x] of Object.entries(trefoil)) {
      for (const [b, y] of Object.entries(trefoil)) {
        squared[Number(a) + Number(b)] = (squared[Number(a) + Number(b)] ?? 0) + x * y;
      }
    }
    expect(jones).toEqual(Object.fromEntries(Object.entries(squared).filter(([, value]) => value !== 0)));
  });

  it('is tied as a reef knot is, but for its second half: round the legs one behind and one in front, and out the other side', () => {
    const [method] = granny.construction?.methods ?? [];
    if (!method) throw new Error('the granny knot says how it is tied');
    expect(checkMethod(granny, method).filter((issue) => issue.level === 'error')).toEqual([]);
    expect(method.steps.map((step) => step.actor)).toEqual([
      ['left', 'end'],
      ['left', 'end'],
      ['left', 'end'],
    ]);
    expect(method.steps.map((step) => step.passes)).toEqual([
      ['under', 'over'],
      ['under', 'over'],
      ['under', 'over'],
    ]);
    expect(method.steps.map((step) => step.result.strands['right']?.length)).toEqual([2, 4, 6]);
  });

  it('is drawn tight by its four ends, and closes on its middle', () => {
    for (const frame of granny.geometry?.frames ?? []) {
      expect(checkFrame(granny, frame).filter((issue) => issue.level === 'error')).toEqual([]);
    }
    const [tied, tight] = [curvesOf('dressed'), curvesOf('tight')];
    for (const which of [0, 1]) {
      const [was, now] = [tied[which]?.points ?? [], tight[which]?.points ?? []];
      for (const end of [0, -1]) {
        expect(Math.abs(now.at(end)?.[0] ?? 0)).toBeGreaterThan(Math.abs(was.at(end)?.[0] ?? 0) + 2);
      }
    }
    // each bight, which reached far past the middle of the knot, is drawn up against the other
    const reach = (curves: typeof tied, which: number): [number, number] => {
      const all = (curves[which]?.points ?? []).map((point) => point[0]);
      return [Math.min(...all), Math.max(...all)];
    };
    expect(reach(tied, 0)[1]).toBeGreaterThan(4);
    expect(reach(tight, 0)[1]).toBeLessThan(2);
    expect(reach(tight, 1)[0]).toBeGreaterThan(-2);
    expect(granny.geometry?.frames.find((each) => each.id === 'tight')?.realises).toBe('topology');
  });
});

describe('the stevedore knot of the library', () => {
  const knot = read('stevedore/knot.json') as KnotDocument;
  const diagram = documentDiagram(knot);
  if (!diagram) throw new Error('the stevedore knot has a diagram');
  const [rope] = knot.components;
  if (!rope) throw new Error('it is a rope');

  it('is a figure-eight knot with one more full turn: six crossings, over and under in turn', () => {
    expect(diagram.crossings).toHaveLength(6);
    const strand = strandOf(diagram, rope.id);
    expect(strand.map(([, pass]) => pass[0]).join('')).toBe('ouououououou');
    // the standing part is crossed four times by the end that goes round it, from the last crossing back to the
    // first; and then the eye twice, by the end that goes through it
    expect(strand.map(([crossing]) => crossing)).toEqual(
      [1, 2, 3, 4, 5, 6, 4, 3, 2, 1, 6, 5].map((n) => strand[n - 1]?.[0]),
    );
    expect(checkDocument(knot).filter((issue) => issue.level === 'error')).toEqual([]);
  });

  it('is the knot 6₁ with its ends joined', () => {
    expect(knot.topology?.closure).toBe('exterior');
    // the polynomial of the stevedore knot of the tables; the figure-eight knot's has five terms, and is its own
    // mirror image
    expect(jonesPolynomial(closeOpenComponents(diagram))).toEqual({
      '-2': 1,
      '-1': -1,
      '0': 2,
      '1': -2,
      '2': 1,
      '3': -1,
      '4': 1,
    });
  });

  it('is tied with the end: a loop, round the standing part once and a half more, and down through the loop', () => {
    const [method] = knot.construction?.methods ?? [];
    if (!method) throw new Error('it says how it is tied');
    expect(checkMethod(knot, method).filter((issue) => issue.level === 'error')).toEqual([]);
    expect(method.steps.map((step) => step.passes ?? [step.pass])).toEqual([
      ['over'],
      ['under', 'over', 'under'],
      ['over', 'under'],
    ]);
    for (const frame of knot.geometry?.frames ?? []) {
      expect(checkFrame(knot, frame).filter((issue) => issue.level === 'error')).toEqual([]);
    }
    expect(knot.geometry?.frames.at(-1)?.realises).toBe('topology');
  });
});

describe("the double fisherman's bend of the library", () => {
  const { document: bend, diagram, curvesOf, passes } = twoRopes('double-fishermans-bend');
  // how far a place is from the line the two ropes run along, side by side
  const out = (point: Point3): number => Math.hypot(point[1], point[2] - 0.3);
  // the turns of a rope, and its end where it leans away: all of it that is not beside the other rope
  const turnsOf = (points: readonly Point3[]): Point3[] => points.filter((point) => out(point) > 1.2);

  it('is two ropes side by side, each with two turns round both and its end back inside them', () => {
    expect(bend.components.map(({ id, kind, closed }) => [id, kind, closed])).toEqual([
      ['left', 'rope', false],
      ['right', 'rope', false],
    ]);
    expect(diagram.crossings).toHaveLength(26);
    // each rope: through the turns of the other, under and over twice; through where its own will be; round
    // both, over them in front and under them behind, twice; and back inside its turns
    expect(passes('left')).toBe('uououououooouuuooouuuoouou');
    expect(passes('right')).toBe(passes('left'));
    expect(checkDocument(bend).filter((issue) => issue.level === 'error')).toEqual([]);
    // the right rope is the left one turned half round in the drawing: both knots are made the same way
    const [left, right] = curvesOf('dressed');
    (left?.points ?? []).forEach((point, i) => {
      expect(right?.points[i]?.[0]).toBeCloseTo(-point[0], 6);
      expect(right?.points[i]?.[1]).toBeCloseTo(-point[1], 6);
      expect(right?.points[i]?.[2]).toBeCloseTo(point[2], 6);
    });
  });

  it('is tied with the end of one rope: through the knot of the other, round both twice, and back through its turns', () => {
    const [method] = bend.construction?.methods ?? [];
    if (!method) throw new Error('the bend says how it is tied');
    expect(checkMethod(bend, method).filter((issue) => issue.level === 'error')).toEqual([]);
    expect(method.steps.map((step) => step.actor)).toEqual(method.steps.map(() => ['left', 'end']));
    expect(method.steps.map((step) => step.passes)).toEqual([
      ['under', 'over', 'under', 'over'],
      ['over', 'over', 'under', 'under'],
      ['over', 'over', 'under', 'under'],
      ['over', 'over', 'under', 'over', 'under'],
    ]);
    // the other rope lies with its knot made from the beginning: every crossing of its own, and those the end
    // has made with it so far
    expect(method.steps.map((step) => step.result.strands['right']?.length)).toEqual([22, 24, 26, 26]);
  });

  it('is drawn tight by its four ends, its two knots up against each other and its ends clear of the ropes', () => {
    for (const frame of bend.geometry?.frames ?? []) {
      expect(checkFrame(bend, frame).filter((issue) => issue.level === 'error')).toEqual([]);
    }
    const [tied, tight] = [curvesOf('dressed'), curvesOf('tight')];
    const apart = (curves: typeof tied): number => {
      const [one, other] = [turnsOf(curves[0]?.points ?? []), turnsOf(curves[1]?.points ?? [])];
      return Math.min(
        ...one.map((point) => Math.min(...other.map((each) => Math.hypot(...point.map((x, c) => x - each[c]!))))),
      );
    };
    // tied, the two knots are well apart along the ropes; tight, they bear on each other
    expect(apart(tied)).toBeGreaterThan(6);
    expect(apart(tight)).toBeLessThan(1.3);
    for (const which of [0, 1]) {
      const [was, now] = [tied[which]?.points ?? [], tight[which]?.points ?? []];
      // each standing part is drawn out, and each end is left longer, not drawn into its knot: it leans away
      // from the other rope, and is held by its own knot alone
      expect(Math.abs(now[0]?.[0] ?? 0)).toBeGreaterThan(Math.abs(was[0]?.[0] ?? 0) + 5);
      expect(out(now.at(-1) as Point3)).toBeGreaterThan(1.5);
      expect(out(now.at(-1) as Point3)).toBeGreaterThan(out(was.at(-1) as Point3) + 1);
    }
  });
});

describe('the round turn and two half hitches of the library', () => {
  const knot = read('round-turn-two-half-hitches/knot.json') as KnotDocument;
  const diagram = documentDiagram(knot);
  if (!diagram) throw new Error('the round turn and two half hitches has a diagram');
  const curvesOf = (id: string) => {
    const frame = knot.geometry?.frames.find((each) => each.id === id);
    if (!frame) throw new Error(`it has a frame "${id}"`);
    return framePolylines(knot, frame);
  };
  const ropeOf = (id: string) => {
    const rope = curvesOf(id).find((curve) => curve.id === 'rope');
    if (!rope) throw new Error('it has its rope');
    return rope;
  };

  it('is one rope round a post: behind it and in front of it twice, and six crossings of its own in its two hitches', () => {
    expect(knot.components.map(({ id, kind, radius }) => [id, kind, radius])).toEqual([
      ['rope', 'rope', 0.5],
      ['post', 'rigid', 1.05],
    ]);
    expect(diagram.crossings).toHaveLength(10);
    // the standing part is crossed four times by the end that goes round it; then the post, behind and in front,
    // twice; and the end: under the stretch between its hitches, over the standing part, behind it, over its own
    // lead; over the end to come, over the standing part, behind it, and out under that stretch
    const strand = strandOf(diagram, 'rope');
    expect(strand.map(([, pass]) => pass[0]).join('')).toBe('uouo' + 'uouo' + 'uouo' + 'oouu');
    // its two half hitches are made the same way: a clove hitch on the standing part, each crossing of the
    // standing part met again by the end, and the two of the end with itself
    const names = strand.map(([crossing]) => crossing);
    expect(names.slice(8)).toEqual([names[8], names[2], names[3], names[8], names[12], names[0], names[1], names[12]]);
    expect(checkDocument(knot).filter((issue) => issue.level === 'error')).toEqual([]);
  });

  it('is tied with the end: twice round the post, and two half hitches round the standing part', () => {
    const [method] = knot.construction?.methods ?? [];
    if (!method) throw new Error('it says how it is tied');
    expect(checkMethod(knot, method).filter((issue) => issue.level === 'error')).toEqual([]);
    expect(method.steps.map((step) => step.actor)).toEqual(method.steps.map(() => ['rope', 'end']));
    expect(method.steps.map((step) => step.passes)).toEqual([
      ['under', 'over'],
      ['under', 'over'],
      ['over', 'under', 'over'],
      ['over', 'under', 'under'],
    ]);
  });

  it('runs round its post one turn and a half, and its standing part straight to it', () => {
    const rope = ropeOf('dressed');
    // the standing part, from its start to the post, lies on one straight line: what goes round it leaves it so
    const before = rope.points.filter((point) => point[0] < -1);
    const straight = before.filter((point) => Math.abs(point[1] - 0.6) < 1e-6 && Math.abs(point[2] + 1.6) < 1e-6);
    expect(straight.length).toBeGreaterThan(40);
    expect(straight[0]).toEqual(rope.points[0]);
    // round the post it passes behind it twice and in front of it twice, each turn a rope's width under the last
    const behind = rope.points.filter((point) => Math.abs(point[0]) < 0.15 && point[2] < -1.4);
    const inFront = rope.points.filter((point) => Math.abs(point[0]) < 0.15 && point[2] > 1.4);
    const heights = (points: readonly Point3[]): number[] =>
      [...new Set(points.map((point) => Math.round(point[1] * 2) / 2))].sort((a, b) => b - a);
    expect(heights(behind)).toEqual([0.5, -0.5]);
    expect(heights(inFront)).toEqual([0, -1]);
  });

  it('is drawn tight by its standing part alone: its end keeps its length, and its turns close on the post', () => {
    for (const frame of knot.geometry?.frames ?? []) {
      expect(checkFrame(knot, frame).filter((issue) => issue.level === 'error')).toEqual([]);
    }
    const [tied, tight] = [ropeOf('dressed'), ropeOf('tight')];
    // what the knot gives up runs out into the standing part, a long way; the end stays where it was
    expect(tight.points[0]?.[0]).toBeLessThan((tied.points[0]?.[0] ?? 0) - 10);
    const [was, now] = [tied.points.at(-1) as Point3, tight.points.at(-1) as Point3];
    expect(Math.hypot(now[0] - was[0], now[1] - was[1], now[2] - was[2])).toBeLessThan(0.5);
    // tied, its hitches stand well clear of the standing part; tight, they lie against it
    const reach = (points: readonly Point3[]): number =>
      Math.max(...points.filter((point) => point[0] < -2.5).map((point) => point[1])) -
      Math.min(...points.filter((point) => point[0] < -2.5 && point[0] > -11).map((point) => point[1]));
    expect(reach(tied.points)).toBeGreaterThan(5);
    expect(reach(tight.points)).toBeLessThan(reach(tied.points) - 1);
  });
});

describe('the Prusik of the library', () => {
  const knot = read('prusik/knot.json') as KnotDocument;
  const diagram = documentDiagram(knot);
  if (!diagram) throw new Error('the Prusik has a diagram');
  const ropeOf = (id: string) => {
    const frame = knot.geometry?.frames.find((each) => each.id === id);
    const rope = frame ? framePolylines(knot, frame).find((curve) => curve.id === 'rope') : undefined;
    if (!rope) throw new Error(`it has its cord in a frame "${id}"`);
    return rope;
  };
  // how far a place is from the middle of the rope the cord is tied round, which lies across the drawing
  const out = (point: Point3): number => Math.hypot(point[1], point[2]);

  it('is a cord round a rope thicker than itself, its two halves each the other in a mirror', () => {
    expect(knot.components.map(({ id, kind, radius }) => [id, kind, radius])).toEqual([
      ['rope', 'rope', 0.3],
      ['rope-held', 'rigid', 0.5],
    ]);
    expect(diagram.crossings).toHaveLength(26);
    // up in front of the rope and round it three times, under where the bar will lie as it goes up in front
    // and as it comes down behind; the bar, over all it lies across; and three turns back, each under the bar
    expect(
      strandOf(diagram, 'rope')
        .map(([, pass]) => pass[0])
        .join(''),
    ).toBe('ouuu'.repeat(3) + 'o' + 'o'.repeat(12) + 'o' + 'uuuo'.repeat(3));
    expect(checkDocument(knot).filter((issue) => issue.level === 'error')).toEqual([]);
    const { points } = ropeOf('dressed');
    // each place of it has its fellow across the middle of the drawing: on the cord, wherever its points are set
    points.forEach((point, i) => {
      if (i % 4 !== 0) return;
      const fellow = Math.min(
        ...points.map((other) => Math.hypot(other[0] + point[0], other[1] - point[1], other[2] - point[2])),
      );
      expect(fellow).toBeLessThan(0.1);
    });
  });

  it('goes round the rope six times, three each side of its two legs, the turns side by side', () => {
    const { points } = ropeOf('dressed');
    // where it passes behind the rope, from one side of it to the other
    const behind: number[] = [];
    points.forEach((point, i) => {
      const next = points[i + 1];
      if (next && point[2] < 0 && point[1] * next[1] <= 0 && point[1] !== next[1])
        behind.push((point[0] + next[0]) / 2);
    });
    behind.sort((a, b) => a - b);
    expect(behind).toHaveLength(6);
    // a cord's width and a little more from one to the next, and none between the two legs
    behind.slice(1).forEach((x, i) => {
      const gap = x - (behind[i] as number);
      if (i === 2) expect(gap).toBeGreaterThan(1.2);
      else expect(gap).toBeCloseTo(0.68, 1);
    });
    // its legs hang side by side, and its bar lies along the rope, in front of every turn
    const [from, to] = [points[0] as Point3, points.at(-1) as Point3];
    expect(to[0] - from[0]).toBeCloseTo(0.68, 1);
    expect(from[1]).toBeLessThan(-4);
    const bar = points.filter(
      (point) => Math.abs(point[0]) < 1.5 && point[1] > 0.3 && point[2] > 0 && out(point) > 1.3,
    );
    expect(bar.length).toBeGreaterThan(8);
    for (const point of bar) expect(point[1]).toBeCloseTo(0.45, 1);
  });

  it('is tied with the end of an open cord: three turns, the bar across them, and three turns back under it', () => {
    const [method] = knot.construction?.methods ?? [];
    if (!method) throw new Error('it says how it is tied');
    expect(checkMethod(knot, method).filter((issue) => issue.level === 'error')).toEqual([]);
    expect(method.steps.map((step) => step.passes)).toEqual([
      ['over', 'under', 'over', 'under', 'over', 'under', 'over'],
      ['over', 'over', 'over', 'over', 'over', 'over'],
      ['over', 'under', 'under', 'under', 'over', 'under', 'under', 'under', 'over', 'under'],
      ['under', 'under', 'over'],
    ]);
  });

  it('is drawn tight by its two legs: its turns close on the rope and on each other', () => {
    for (const frame of knot.geometry?.frames ?? []) {
      expect(checkFrame(knot, frame).filter((issue) => issue.level === 'error')).toEqual([]);
    }
    const [tied, tight] = [ropeOf('dressed'), ropeOf('tight')];
    const turns = (points: readonly Point3[]): Point3[] => points.filter((point) => point[1] > -0.3);
    const reach = (points: readonly Point3[]): number => Math.max(...turns(points).map((point) => Math.abs(point[0])));
    // as tied, the last turn stands clear of the others, to lie across them; tight, none stands off the rope
    expect(Math.max(...turns(tied.points).map(out))).toBeGreaterThan(1.3);
    expect(Math.max(...turns(tight.points).map(out))).toBeLessThan(1);
    expect(Math.min(...turns(tight.points).map(out))).toBeGreaterThan(0.7);
    expect(reach(tight.points)).toBeLessThan(reach(tied.points) - 0.4);
    // and both legs are drawn down, alike
    for (const end of [0, -1]) {
      expect(tight.points.at(end)?.[1]).toBeLessThan((tied.points.at(end)?.[1] ?? 0) - 2);
    }
    expect(tight.points[0]?.[1]).toBeCloseTo(tight.points.at(-1)?.[1] ?? 0, 1);
  });
});

describe('laying out a drawing', () => {
  // a loop: the rope goes round and passes over itself once
  const loop: Layout = {
    id: 'loop',
    rope: {},
    path: [
      [-6, 0],
      [0, 0, 'under'],
      [4, 1],
      [4, 5],
      [0, 6],
      [-1, 3],
      [0, 0, 'over'],
      [1, -4],
    ],
    parts: [{ id: 'eye', type: 'loop', from: { visit: 1, by: 1 }, to: { visit: 2, by: -1 } }],
  };

  it('reads the diagram from the shape, and places the parts by the crossings the rope meets', () => {
    const document = layOut(loop);
    const diagram = documentDiagram(document);
    if (!diagram) throw new Error('a drawing has a diagram');
    expect(strandOf(diagram, 'rope').map(([, pass]) => pass)).toEqual(['u', 'o']);
    const [rope] = document.components;
    const [eye] = document.parts ?? [];
    expect(rope).toMatchObject({ kind: 'rope', closed: false, radius: 0.5 });
    // the eye is the rope between its two passes of the crossing, less a diameter at each side
    expect(eye?.from).toBeGreaterThan(6);
    expect(eye?.to).toBeLessThan((rope?.length ?? 0) - 4);
    expect((eye?.to ?? 0) - (eye?.from ?? 0)).toBeGreaterThan(8);
    // the rope passes half its height above and below the plane at the crossing
    const heights = document.geometry?.frames[0]?.curves['rope']?.points.map((point) => point[2]);
    expect(heights).toEqual([0, -0.65, 0, 0, 0, 0, 0.65, 0]);
  });

  it('refuses a place at a crossing the rope does not meet', () => {
    const lost: Layout = { ...loop, parts: [{ id: 'eye', type: 'loop', from: 'start', to: { visit: 3 } }] };
    expect(() => layOut(lost)).toThrow(/no crossing 3/);
  });

  it('writes the steps of a method with the diagram each of them leaves', () => {
    const tied = layOut({
      ...loop,
      method: { id: 'with-the-end', start: 8, steps: [{ id: 'cross', op: 'cross', pass: 'over', to: 'end' }] },
    });
    const [method] = tied.construction?.methods ?? [];
    expect(method).toMatchObject({ frame: 'dressed', start: 8 });
    expect(method?.steps[0]).toMatchObject({ id: 'cross', actor: ['rope', 'end'], pass: 'over' });
    expect(method?.steps[0]?.result.crossings).toHaveLength(1);
  });
});

describe('a drawing of several ropes', () => {
  // one rope lies across; the other comes up from below, over it
  const cross: Layout = {
    id: 'cross',
    ropes: [
      {
        id: 'across',
        radius: 0.4,
        path: [
          [-5, 0],
          [0, 0, 'under'],
          [5, 0],
        ],
      },
      {
        id: 'up',
        radius: 0.4,
        end: 'working',
        path: [
          [0, -6],
          [0, -3],
          [0, 0, 'over'],
          [0, 4],
        ],
      },
    ],
    parts: [{ id: 'end', type: 'tail', rope: 'up', from: { visit: 1, by: 1 }, to: 'end' }],
    method: {
      id: 'over',
      rope: 'up',
      start: 2,
      steps: [{ id: 'cross', op: 'cross', pass: 'over', to: 'end' }],
    },
  };
  const document = layOut(cross);

  it('makes each a rope of the document, with its own length and its own curve', () => {
    expect(document.components).toEqual([
      {
        id: 'across',
        kind: 'rope',
        closed: false,
        radius: 0.4,
        length: 10.095,
        ends: { start: { role: 'standing' }, end: { role: 'tail' } },
      },
      {
        id: 'up',
        kind: 'rope',
        closed: false,
        radius: 0.4,
        length: 10.14,
        ends: { start: { role: 'standing' }, end: { role: 'working' } },
      },
    ]);
    expect(Object.keys(document.geometry?.frames[0]?.curves ?? {})).toEqual(['across', 'up']);
    expect(checkDocument(document).filter((issue) => issue.level === 'error')).toEqual([]);
  });

  it('counts the crossings each rope meets along itself, and places a part on the rope it names', () => {
    const diagram = documentDiagram(document);
    if (!diagram) throw new Error('a drawing has a diagram');
    expect(strandOf(diagram, 'across').map(([, pass]) => pass)).toEqual(['u']);
    expect(strandOf(diagram, 'up').map(([, pass]) => pass)).toEqual(['o']);
    // the crossing is six along the rope that comes up, and a little more as it rises over the other
    expect(document.parts).toEqual([{ id: 'end', component: 'up', from: 7.079, to: 10.14, type: 'tail' }]);
    expect(() =>
      layOut({ ...cross, parts: [{ id: 'end', type: 'tail', rope: 'down', from: 'start', to: 'end' }] }),
    ).toThrow(/no rope "down"/);
  });

  it('leads the rope its method names, while the others lie as they are drawn', () => {
    const [method] = document.construction?.methods ?? [];
    if (!method) throw new Error('the drawing says how it is tied');
    expect(method.steps[0]).toMatchObject({ actor: ['up', 'end'], pass: 'over', to: 10.14 });
    expect(method.steps[0]?.result.strands).toEqual({ across: [['c1', 'u']], up: [['c1', 'o']] });
    expect(checkMethod(document, method).filter((issue) => issue.level === 'error')).toEqual([]);
  });

  it('draws no rope where it is given none', () => {
    expect(() => layOut({ id: 'nothing' })).toThrow(/draws no rope/);
  });
});

describe('a drawing of a rope tied round a thing', () => {
  const layout: Layout = {
    id: 'round-a-post',
    rope: { radius: 0.5 },
    things: [{ id: 'post', from: [0, -3, 0], to: [0, 3, 0], radius: 1 }],
    path: [
      [-6, 0, 0],
      [-2, 0.2, 2],
      [0, 0.3, 2],
      [2, 0.4, 2],
      [6, 0.5, 0],
    ],
  };
  const document = layOut(layout);

  it('makes the thing a straight rigid component, with its radius and length', () => {
    expect(document.components[1]).toEqual({ id: 'post', kind: 'rigid', closed: false, radius: 1, length: 6 });
    const axis = document.geometry?.frames[0]?.curves['post'];
    expect(axis?.type).toBe('polyline');
    expect(axis?.points[0]).toEqual([0, -3, 0, 0]);
    expect(axis?.points.at(-1)).toEqual([0, 3, 0, 6]);
  });

  it('meets the thing where the rope passes over it, as a crossing of the diagram', () => {
    const strands = document.topology?.diagram.strands ?? {};
    expect(strands['rope']).toHaveLength(1);
    expect(strands['rope']?.[0]?.[1]).toBe('o');
    expect(strands['post']?.[0]?.[1]).toBe('u');
  });
});
