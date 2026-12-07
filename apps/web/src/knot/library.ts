/**
 * The knots of the library that the interface can show. They are the files under `content/knots`,
 * built into the application: an instance shows the library it was built with.
 */
import type { KnotDocument } from '@idontknot/core';
import bowlineEntry from '../../../../content/knots/bowline/entry.json';
import bowline from '../../../../content/knots/bowline/knot.json';
import carrickBendEntry from '../../../../content/knots/carrick-bend/entry.json';
import carrickBend from '../../../../content/knots/carrick-bend/knot.json';
import cloveHitchEntry from '../../../../content/knots/clove-hitch/entry.json';
import cloveHitch from '../../../../content/knots/clove-hitch/knot.json';
import doubleFishermansEntry from '../../../../content/knots/double-fishermans-bend/entry.json';
import doubleFishermans from '../../../../content/knots/double-fishermans-bend/knot.json';
import doubleOverhandEntry from '../../../../content/knots/double-overhand/entry.json';
import doubleOverhand from '../../../../content/knots/double-overhand/knot.json';
import figureEightEntry from '../../../../content/knots/figure-eight/entry.json';
import figureEight from '../../../../content/knots/figure-eight/knot.json';
import figureEightLoopEntry from '../../../../content/knots/figure-eight-loop/entry.json';
import figureEightLoop from '../../../../content/knots/figure-eight-loop/knot.json';
import grannyKnotEntry from '../../../../content/knots/granny-knot/entry.json';
import grannyKnot from '../../../../content/knots/granny-knot/knot.json';
import larksHeadEntry from '../../../../content/knots/larks-head/entry.json';
import larksHead from '../../../../content/knots/larks-head/knot.json';
import overhandLoopEntry from '../../../../content/knots/overhand-loop/entry.json';
import overhandLoop from '../../../../content/knots/overhand-loop/knot.json';
import overhandEntry from '../../../../content/knots/overhand/entry.json';
import overhand from '../../../../content/knots/overhand/knot.json';
import prusikEntry from '../../../../content/knots/prusik/entry.json';
import prusik from '../../../../content/knots/prusik/knot.json';
import reefKnotEntry from '../../../../content/knots/reef-knot/entry.json';
import reefKnot from '../../../../content/knots/reef-knot/knot.json';
import sheetBendEntry from '../../../../content/knots/sheet-bend/entry.json';
import sheetBend from '../../../../content/knots/sheet-bend/knot.json';
import roundTurnEntry from '../../../../content/knots/round-turn-two-half-hitches/entry.json';
import roundTurn from '../../../../content/knots/round-turn-two-half-hitches/knot.json';
import singleColumnTieEntry from '../../../../content/knots/single-column-tie/entry.json';
import singleColumnTie from '../../../../content/knots/single-column-tie/knot.json';
import stevedoreEntry from '../../../../content/knots/stevedore/entry.json';
import stevedore from '../../../../content/knots/stevedore/knot.json';
import timberHitchEntry from '../../../../content/knots/timber-hitch/entry.json';
import timberHitch from '../../../../content/knots/timber-hitch/knot.json';

/** What a knot is for in one discipline, by language code; and what it is shown tied to there, if anything. */
export interface KnotUse {
  readonly text: Readonly<Record<string, string>>;
  readonly object?: string;
}

/**
 * What the library says about a knot that is not its shape: what it and its parts are called, what kind of
 * knot it is, and what it is for in each discipline that uses it.
 */
export interface LibraryEntry {
  readonly knot: string;
  /** The name of the knot in each language, by language code. */
  readonly names: Readonly<Record<string, string>>;
  /** What it is for, as a kind: one of the categories of the library. */
  readonly category?: string;
  /** What it is for in each discipline that uses it, by discipline. A discipline that is not here does not show it. */
  readonly uses?: Readonly<Record<string, KnotUse>>;
  /** Whether it jams after it has taken a load, or still unties easily, by language code. Every knot says it. */
  readonly afterLoad: Readonly<Record<string, string>>;
  /** What to take care of when it is tied and used, by language code. Every knot says it. */
  readonly cautions: Readonly<Record<string, string>>;
  /** The name of each named part of its ropes, by part and by language code. */
  readonly parts: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /** For each method of tying: its name, and what each of its steps tells the person to do, by language code. */
  readonly methods?: Readonly<
    Record<
      string,
      {
        readonly name: Readonly<Record<string, string>>;
        readonly steps: Readonly<Record<string, Readonly<Record<string, string>>>>;
      }
    >
  >;
}

export interface LibraryKnot {
  readonly document: KnotDocument;
  readonly entry: LibraryEntry;
}

export const KNOTS: Readonly<Record<string, LibraryKnot>> = {
  // JSON has no tuples and no literal types, so the file is taken on trust here; `checkDocument` then checks it
  bowline: { document: bowline as unknown as KnotDocument, entry: bowlineEntry },
  'carrick-bend': { document: carrickBend as unknown as KnotDocument, entry: carrickBendEntry },
  'clove-hitch': { document: cloveHitch as unknown as KnotDocument, entry: cloveHitchEntry },
  'double-fishermans-bend': { document: doubleFishermans as unknown as KnotDocument, entry: doubleFishermansEntry },
  'double-overhand': { document: doubleOverhand as unknown as KnotDocument, entry: doubleOverhandEntry },
  'figure-eight': { document: figureEight as unknown as KnotDocument, entry: figureEightEntry },
  'figure-eight-loop': { document: figureEightLoop as unknown as KnotDocument, entry: figureEightLoopEntry },
  'granny-knot': { document: grannyKnot as unknown as KnotDocument, entry: grannyKnotEntry },
  'larks-head': { document: larksHead as unknown as KnotDocument, entry: larksHeadEntry },
  overhand: { document: overhand as unknown as KnotDocument, entry: overhandEntry },
  'overhand-loop': { document: overhandLoop as unknown as KnotDocument, entry: overhandLoopEntry },
  prusik: { document: prusik as unknown as KnotDocument, entry: prusikEntry },
  'reef-knot': { document: reefKnot as unknown as KnotDocument, entry: reefKnotEntry },
  'round-turn-two-half-hitches': { document: roundTurn as unknown as KnotDocument, entry: roundTurnEntry },
  'sheet-bend': { document: sheetBend as unknown as KnotDocument, entry: sheetBendEntry },
  'single-column-tie': { document: singleColumnTie as unknown as KnotDocument, entry: singleColumnTieEntry },
  stevedore: { document: stevedore as unknown as KnotDocument, entry: stevedoreEntry },
  'timber-hitch': { document: timberHitch as unknown as KnotDocument, entry: timberHitchEntry },
};

/** A text of an entry in this language, or in English when the entry does not have it. */
export function inLanguage(texts: Readonly<Record<string, string>> | undefined, language: string): string {
  return texts?.[language] ?? texts?.['en'] ?? '';
}
