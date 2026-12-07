# Architecture

This document describes the intended structure and says, at the end, how much of it exists. The decisions behind it are in [docs/adr](docs/adr/README.md).

## Principles

1. **The model comes first.** A knot is a document with a topology, a geometry and a construction (ADR 0001). Everything else reads or writes that document.
2. **The core knows nothing about the screen.** It has no dependency on a renderer, a UI framework or the DOM (ADR 0007).
3. **One implementation of the mathematics**, used by the browser and the server alike (ADR 0008).
4. **One container, one process, one data directory.** No services to orchestrate.
5. **Nothing is claimed that was not checked.** Comparisons return a grade with evidence (ADR 0006); content claims carry a source.

## Packages

```mermaid
flowchart TD
    web["apps/web<br/>interface and 3D viewport"] --> core["packages/core<br/>knot model and algorithms"]
    server["apps/server<br/>API, accounts, storage"] --> core
    web -. "HTTP, JSON" .-> server
```

| Package | Responsibility | May depend on |
| --- | --- | --- |
| `packages/core` | Document types and validation; diagrams (planarity, faces, PD codes, moves); extracting a diagram from geometry; invariants; graded comparison; geometric checks | Nothing at run time |
| `apps/web` | The interface: library, viewer, tutorials, laboratory. The 3D viewport. Translations. | `core`, React, Three.js |
| `apps/server` | The HTTP API, sessions, the database, serving the built interface and the library | `core`, Hono |

The direction of dependencies is enforced by lint rules: `core` may import neither of the applications, nor React, nor Three.js.

## At run time

```mermaid
flowchart LR
    subgraph Browser
        ui["interface"] --> vp["3D viewport"]
        ui --> cw["core, in a worker"]
    end
    subgraph Container
        api["server"] --> cs["core"]
        api --> db[("SQLite<br/>/data")]
        api --> lib[["library files<br/>built into the image"]]
    end
    ui -- "HTTP" --> api
```

- The browser runs the core itself. Checking a tutorial step while the user drags a rope cannot wait for a network round trip, and the application should work offline.
- Heavy computations run in a worker, so the interface stays responsive. The core's plain-data interface makes that possible.
- The server validates what it stores with the same core, serves the library, and holds accounts and user-created documents.

## Data

| Data | Where | Format |
| --- | --- | --- |
| Library content | Files in the repository, packaged into the image (ADR 0009) | Knot documents and library entries as JSON; texts per language |
| User-created documents, accounts, sessions | SQLite in the data directory | Knot documents stored as JSON |
| Interface text | Translation files in `apps/web` | i18next resources, English and Spanish |
| Preferences such as language | The browser | Local storage |

The knot document format is specified in [docs/spec/knot-document-model.md](docs/spec/knot-document-model.md). Identifiers, codes and mathematical notation are never translated.

## The 3D viewport

The viewport is an imperative module around Three.js, wrapped by a single React component. It receives geometry frames (centerlines with a radius) and display options, and reports pointer interactions in terms of the rope: which component, at which material coordinate.

It owns the tube geometry (rotation-minimising frames, updated in place), picking against centerlines, the camera, and the treatment that makes over and under legible. It does not compute topology; it asks the core.

A 2D diagram view is drawn from the topology layer, not from the 3D picture. It is both the unambiguous statement of over and under and the accessible alternative to the canvas.

## Tests

| Layer | Tool | What it covers |
| --- | --- | --- |
| Core | Vitest, fast-check | Unit tests, property tests, and agreement with the oracle fixtures |
| Interface | Vitest with Testing Library | Components and state |
| End to end | Playwright with axe | Real user flows in a browser, with accessibility checks |
| Container | CI job | The image builds, starts, answers `/healthz`, runs as the right user |

The strategy for the mathematics is in [docs/spec/validation-strategy.md](docs/spec/validation-strategy.md).

## Deployment

One image built from this repository. Configuration by environment variables. Data under `/data`, so a backup is a copy of that directory. The process runs as a non-root user and honours `PUID` and `PGID`. The application is meant to run on a private network; it is not designed to be exposed to the internet.

## What exists today

As of 2026-12-02. This section is updated with every pull request that changes it.

| Part | State |
| --- | --- |
| `packages/core` | Diagrams: structure checks (rules T1, T2), the surface a code is drawn on (T3), the faces of rope ends (T5), PD codes, mirror, closure and joining of components. The Kauffman bracket and Jones polynomial. Closed braids, torus braid words, torus knots and links as curves. Extraction of a diagram from polylines in space. Knot documents: components, parts, the topology layer, geometry frames with their curves, and the rules a frame must keep (G1 to G5), including that it is the diagram it claims to be. The construction layer for methods led with the end of a rope, or with its bight, the rope then laid from both its ends at once: each step is checked against the shape and against the operation it names, and an operation that is not checked yet is noted. Tightening: the shapes a knot of one open rope passes through as it is drawn tight by both ends, kept in its document as frames; until no hole is seen in it from the front; an eye keeps its shape and goes with the knot, and a straight rigid thing the knot is tied round, such as a post, stays where it is and the rope does not pass into it; a knot tied in a bight is drawn tight dressed, from the middle line of its pair, whose two strands bear on the rest of the knot, and turned in its bends once it is tight, its eye drawn up against the knot where its drawing says so; a knot such as the timber hitch is drawn tight by its standing part alone; a tie keeps its turns round a column still and draws only its knot tight, its ends drawn towards given ways, the pair lying flat on what it lies on, the column, the turns round it or its own standing part; a lashing, drawn tight turn by turn as it is tied, is not drawn tight afterwards; several ropes tied together, as the two of a reef knot, are drawn tight together, each by its two ends and bearing on the others as on itself, until their knot gives no more rope; each of its own thickness, as a sheet bend's two, bending as a rope of that thickness may; or by their standing parts alone, their short ends left as they are, as a bend's. Laying out: the document of a knot of one open rope, or of several, from a drawing of it in the plane, with the straight rigid things it is tied round, which is how the knots of the library are written (`tools/knots`). Not yet: rigid objects other than straight ones, tightening of other knots, the other operations of the construction layer, the JSON Schema, moves, graded comparison beyond "the same drawing", other invariants. |
| `content` | The library, one folder per knot, under its own licence (CC BY-SA 4.0). Eighteen knots so far: the overhand, double overhand, figure-eight and stevedore knots, the bowline and the figure-eight loop, and five tied round a thing: the clove hitch, the lark's head, the timber hitch and the round turn and two half hitches round a post, and the Prusik, a cord round a rope thicker than itself. Then two in Shibari, of a doubled rope tied with its bight: the single column tie, round a column as thick as an arm, and the overhand loop. And five of two ropes: the reef knot and the granny knot it is mistaken for, the sheet bend, its bight of the thicker rope, the carrick bend, and the double fisherman's bend, each rope knotted round the other. Sets of knots tied into one thing, such as the square lashing, wait under `content/structures` for a section of their own, out of the library. Each has a drawing, from which its knot document is made (its parts, its diagram, its shape in space, a method of tying it and the frames of its tightening), and an entry with its name, the names of its parts and the instructions of each step in each language. The tests check every knot document and method with the core, and every entry against its document. Not yet: the rest of a library entry (classification, texts, claims with sources). |
| `apps/server` | A health check, a diagram check that uses the core, and serving the built interface, compressed, with the files of the build marked to be kept for good. Not yet: accounts, storage, the library. |
| `apps/web` | The shell in English and Spanish, the disciplines, the library and the laboratory. The application opens on the disciplines until one is chosen; it is remembered, can be changed at the top right of every page, and decides which knots are listed, under which categories, in which rope, and what is said of their use. A knot can be shown, when asked for in its Use tab, tied to a plate or round a post, drawn in wood computed in a worker; a knot tied round a post is shown round its own, as it is drawn; a binding round what it binds, a furled sail or a parcel, its standing parts going on round it. The library is the list of its knots, which the application opens on, each with a picture drawn by a viewport that is never seen; a knot that is chosen opens above the list, which stays under it as a row. The page of a knot: its rope in 3D, the parts of its rope named on it and brought out when chosen, and what the core computes for it; it also checks that the shape is the diagram it claims, and says so only when it is not. On the same page the knot is tied, from the same view: the rope is fed from its standing part and slides along the way of the knot as far as its end has been led, or comes in from both its ends at once as far as its bight has been led, step by step, played, paused, stepped or dragged, at three speeds, with the instruction of each step beside it. And a torus knot laboratory with a 3D view and the values the core computes. The viewport draws one or several ropes in one of six rope styles and orbits: laid rope as its three strands, braided rope with its woven sheath, or a smooth line; natural fibre has loose fibres; the ropes are lit by a room and a key light and shade each other where one passes over another. The surfaces of the ropes are computed, in a worker, once: the page shares them between its views, and the browser keeps them for the next visit, until a build changes how they are computed. An open rope ends as rope of its kind does: frayed, melted, or cut across with its core showing. A knot whose document says how it is tightened can be tightened and loosened again, all its ropes together where it is of several: the view turns one stored shape into the next, closes in on the knot, and moves its key light up over it; while the rope moves it is drawn more lightly, without its loose fibres, and in full again at rest; its shadows are always as fine as they can be where the view looks. Automated browsers get a plain drawing unless they ask for the full one. On every page a switch shows the 2D diagram in place of the 3D picture: drawn with gaps where a rope passes under, with its crossings numbered and the parts named. The pages share one layout, which fits one screen of a laptop. Not yet: a worker for the core (it runs on the main thread), picking, a search of the library. |
| Container | One image, non-root, `PUID`/`PGID`, `/healthz`. The data directory exists and nothing is stored in it yet. |
| CI | Two stages on GitHub-hosted runners: commit messages, secrets, audit, types, lint, tests, build; then end-to-end tests and the image. |

The server and the core run from their TypeScript source: Node removes the types as it loads them. Only the interface has a build step.
