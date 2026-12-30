---
name: glaze
description: >
  Build UI with Glaze (@celados/glaze for Solid, flutter/glaze for Flutter): UI SDK behavior
  polished with Fluid Functionalism's look and motion. Use when building or reviewing UI in a
  Glaze app, choosing a component or reading its props, theming, or building a surface no
  component covers (canvas, drag and drop, reorder, calendar spans, virtual list, sheet, cell
  grid, chat log, undo), rendering Markdown or a streamed LLM reply, or before adding a UI
  library for one.
---

# Glaze

Glaze is UI SDK's behavior with Fluid Functionalism's look and motion. Every interface is built in
two passes, and each has one owner:

1. **Behavior from [UI SDK](https://github.com/vercel-labs/ui)**: keyboard, focus, selection,
   dismissal, popups, drag and drop, gestures, ARIA, screen-reader messages, the change contract.
   A Glaze component is a UI SDK component; a surface the catalog lacks is composed from UI SDK's
   behaviors, never from a second UI library or `div`s with pointer handlers.
2. **Polish from Glaze**: tokens, style functions on each part, motion (state motion as CSS on
   `data-*`, springs and pointer-following in `motion/*`), so the block reads as the same product.

Apps adapt within it: they pick themes, variants and documented props; a look Glaze lacks is a
Glaze change, not an override of its internals. [The Glaze System](references/system.md) holds the
rules.

Two platforms share the model:

- **Web, Solid 2**: `@celados/glaze`, this page and its references. Solid's own rules (state,
  async, actions feeding a block) are the `solid2` skill's.
- **Flutter**: `flutter/glaze` in the repository, the same tokens, motion and UI SDK behavior
  model on [rill](https://github.com/celados/rill) signals: [Glaze for Flutter](references/flutter.md).

## Choose the level

| The need                                                                                                | Use                                                            | Read                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| A catalog component's look and structure fit                                                            | The component, `@celados/glaze/<name>`                         | [Find a component](#find-a-component-and-its-props)                                                                                                |
| Its structure does not fit (free-form content, another arrangement)                                     | Compose the four layers                                        | [The four layers](#the-four-layers)                                                                                                                |
| No component has the behavior (canvas, reorder, spans, sheet, virtual list, cell grid, chat log, undo…) | UI SDK behaviors in a primitive of your own, then Glaze's look | [UI SDK](references/ui-sdk.md): its skill, the capability map with sink tiles, porting a tile; [a primitive of your own](#a-primitive-of-your-own) |
| A composition, screen or expressive effect                                                              | A pattern to copy                                              | [Patterns](#shapes-of-the-api)                                                                                                                     |

## The four layers

| Layer      | Import                             | What it is                                                                        |
| ---------- | ---------------------------------- | --------------------------------------------------------------------------------- |
| Components | `@celados/glaze/<name>`            | Pre-bound compositions: behavior, look and motion in one (`<Switch label="…" />`) |
| Primitives | `@celados/glaze/primitives/<name>` | UI SDK's components and core re-exported, plus Glaze's own: behavior, no look     |
| Style      | `@celados/glaze/stylex/<name>`     | The look, one style function per part, returning `{ class, style }` to spread     |
| Motion     | `@celados/glaze/motion/<name>`     | JavaScript motion: `create…()` returns handlers, `attach…(el)` takes the element  |

**Use the component** when its look and structure fit: its props are UI SDK's for that
component, verbatim (UI SDK's page `node_modules/@ui-sdk/solid/docs/components/<name>.md`
documents them), plus Glaze's data props (`label`, `icon`, `description`), `size`, `color`
and `styles`; `render` swaps the host element. **Compose the layers** when the structure does
not fit: free-form content, another arrangement of the parts, an element of your own. Every
component is written from these layers alone, so a composition behaves and looks the same.
The Switch component, composed:

```tsx
import { createSwitchDrag } from '@celados/glaze/motion/switch'
import { Switch, SwitchThumb } from '@celados/glaze/primitives/switch'
import { switchStyle } from '@celados/glaze/stylex/switch'

const drag = createSwitchDrag()
const sw = switchStyle({ color: 'success' })
;<label {...sw.row()} {...drag}>
	<Switch {...sw.track()} defaultChecked>
		<SwitchThumb {...sw.thumb()} />
	</Switch>
	<span {...sw.label()}>Wi-Fi</span>
</label>
```

Each `src/stylex/<name>.ts` documents the structure its selectors assume (which parts, which
`data-slot`s, which element is the direct child of which); keep it. State motion (open, close,
checked, hover) is CSS inside the style functions, so only pointer-following and shared motion
needs `motion/*`.

## A primitive of your own

When neither a component nor UI SDK's catalog has the behavior, build a primitive the way UI SDK
builds its own, then give it Glaze's look:

1. **Behavior.** Find the behaviors and the sink tile that already composes them in
   [the capability map](references/ui-sdk.md#2-find-the-behavior-the-capability-map), read UI
   SDK's `create-component.md` at the pinned version, and port the tile
   ([UI SDK §4](references/ui-sdk.md#4-port-a-tile-or-behavior-example-to-a-glaze-primitive)).
   `@ui-sdk/core` is UI SDK's core (`definePrimitive`, `createChange`, `live`, `css`, and every
   behavior); `createParts` from `@ui-sdk/solid/primitive` turns it into Solid parts; test it
   with `@ui-sdk/core/testing`. Install both at the version Glaze's `peerDependencies` name,
   so the app runs one core.
2. **Look.** Glaze tokens through StyleX on each part; a part that matches a Glaze part
   reuses its style function (`stylex/control-frame` for a field-like box, `stylex/menu` or
   `stylex/listbox` items for rows, `stylex/fluid-hover` for a sliding hover, `stylex/dnd` for
   drag states: [drag and drop](references/drag-and-drop.md)), and
   [the system](references/system.md) holds the tokens and gating. StyleX styles one element
   from its own props; a rule that acts across components at page or section level
   (container-to-descendant) is plain CSS over Glaze's tokens instead.
3. **Motion.** State motion (open, checked, hover) is CSS on the parts' `data-*` state
   attributes and `data-starting-style` / `data-ending-style`; only pointer-following or
   shared motion uses `motion/*` (`motion/fluid-hover`, `motion/dnd`), and JavaScript motion
   never owns presence.

## Find a component and its props

1. **Find it** in [the catalog](references/catalog.md): every public module in one line,
   grouped by need, with the file and type that hold its props. Between close candidates,
   read [selection](references/selection.md).
2. **Read its props type** in the installed package, the version the app runs. Glaze ships
   TypeScript source, not `.d.ts`: the catalog's file is the declaration, every option
   carries its JSDoc. From the app's package directory:

   ```sh
   G=$(readlink -f node_modules/@celados/glaze)   # monorepo: apps/<app>/node_modules/@celados/glaze
   rg -n -A60 'export type InputOptions' "$G/src/stylex/input.ts"
   ```

   Style-function options live in `src/stylex/<name>.ts`; component props in
   `src/components/<name>.tsx`. A component also takes its UI SDK primitive's props
   verbatim (the props type says which; UI SDK's page documents them). This skill and the
   repository may be newer than the installed version (`$G/package.json`), so the
   installed source decides.

3. **Search the options before styling.** A border, ring, size, density, color, tone or
   icon slot on a Glaze element is usually an option (`input({ size: 'compact' })` pins an input's
   density). Hand-written styles on a Glaze element come after the options type has
   no answer.
4. **Read the story** the catalog names for compound parts and state ownership, import
   the public path (`@celados/glaze/<module>`), and run the app's typecheck.

## Shapes of the API

- **Components** take data props (`label`, `icon`, `description`) and change their host
  element only through `render` (a function; its props already carry `children`). Free-form
  content uses UI SDK's parts directly (`@ui-sdk/solid/<name>`) with the component's style
  functions (`@celados/glaze/stylex/<name>`). Native attributes and handlers
  reach the host (mark rows with `data-*` on the component); your handler runs before Glaze's
  behavior, so `preventDefault()` stops it.
- **Buttons** (`@celados/glaze/button`): `<Button label="Settings" leadingIcon={IconSettings} />` is the default, with `trailingIcon`, `shortcut`, `loading`, async `onClick` pending, and `render={(p) => <a {...p} href="/settings" />}` for links. For triggers owned by another primitive (`MenuTrigger`, `PopoverTrigger`), bare links, or custom `busyContent`, use `buttonStyle()` / `button()` from `@celados/glaze/stylex/button` (the root is always a centered flex row with `size.buttonGap`, so bare glyph + label children align automatically).
- **Style functions** (`stylex/<name>`, for every component and for looks with no component:
  `input`, `text`, `kbd`, `skeleton`, `dnd`, `aspect-ratio`, `fluid-hover`) return `class`/`style` to spread on your own element: `<a {...button({ variant: 'link' })}>`. Multi-part ones return part functions:
  `const b = buttonStyle(options); <a {...b.root()}><Icon {...b.icon()} /><span {...b.label()}>Settings</span></a>`. Extra StyleX styles or a
  `createTheme` theme compose after the recipe and win conflicts; a later `class` lands
  beside the recipe's atomic classes with no defined winner, so pass the style in instead.
- **`styles`** on a component is for one instance's layout or a one-off look. Every part that has a
  look takes it. Never spread `stylex.props(x)` (or pass its `class`) on such a part: the element
  then has two StyleX results, and which one wins hangs on the order of the sheet. The dev server
  reports it as a `[stylex] … two props() results` console error.
- **State** enters a block as controlled props (`value`, `open`, `checked`, `items`); its
  callbacks start the app's action. The block owns only its interaction state. In Solid 2, the
  `solid2` skill's `ui-sdk-blocks.md` covers async data and mutations feeding a block.
- **Charts** (`@celados/glaze/*-chart`, `@celados/glaze/charts/kit`, `@celados/glaze/charts/<family>`):
  declarative charts built on the optional peer `@tanstack/charts` (import `@celados/glaze/chart.css`
  once beside `reset.css`). Styled chart components take data props only; for custom plot overlays or
  headers driven by live selection/hover state, compose a family shell from
  `@celados/glaze/charts/<family>` with its `overlay?: (chart: <Family>ChartState) => JSX.Element` prop
  and `PlotOverlay` from `@celados/glaze/charts/kit`.
- **Patterns** ([`patterns/`](https://github.com/celados/glaze/tree/main/patterns), not in the package): blocks, screens, expressive
  effects (ActionSwap, StatefulButton, TextMotion, …) and the agent-interface kit. Copy the
  folder (with the patterns and `patterns/shared/` helpers it imports) into the app and adapt
  it; it imports Glaze only through `@celados/glaze/*`. The app owns
  network, persistence and authorization.

## Markdown and streamed replies

Markdown has two renderers, by where it renders. In the browser, finished or arriving token by
token (an assistant reply, a support answer, chat history from an API), it is `Markdown` from
`@celados/glaze/markdown`; never a Markdown library's HTML set as `innerHTML` per update (every
update rebuilds the whole reply: it flickers, drops selection and shifts the layout), and never
a React-based renderer. On the server, rendered once and cached (an article, docs, a changelog),
it is `renderMarkdown` (below). There is no server-rendered Markdown that the browser takes over.

```tsx
import { Markdown } from '@celados/glaze/markdown'

;<Markdown text={reply()} streaming={status() === 'streaming'} size="compact" />
```

- Pass the **accumulated** text, not the latest chunk, and `streaming` while it arrives: blocks
  that are complete stay the same DOM nodes, the growing tail is patched in place, unfinished
  syntax (`**bol`, an open code fence) renders as its finished shape, and the root is `aria-busy`.
  `animated` fades new text in, `caret` adds a caret; both only while streaming.
- The app imports `@celados/glaze/markdown.css` once, beside `reset.css`. It styles the parser's
  HTML (`[data-markdown="…"]`) from Glaze's tokens; restyle through its `--md-*` properties, not
  StyleX on the elements. It sits in a layer below StyleX and names only the parser's elements, so
  `styles` on the root win and a component inside an article keeps its own look; plain CSS of the
  app outside a layer wins over it.
- Raw HTML is dropped and unsafe URL schemes are rejected. `urlTransform` rewrites or blocks
  links and images as they are formatted; changing it later leaves completed blocks as they
  were, so set the policy before the text arrives. `allowedHtml` keeps the raw tags it names,
  and `components` hooks rewrite an element's HTML string (add a class, an icon) that is
  inserted as trusted markup: escape any model text a hook adds.
- **Islands** put a live Solid component inside the text: the model writes a
  ` ```island-NAME ` fence whose body is JSON with a stable `id`, and
  `islands={{ NAME: { render: (data) => <… />, fallback: 'text' } }}` mounts it. The component
  is created once per `id` and `data()` follows edits to the JSON, so its state survives new
  text, a new label or a moved fence; `accepts` (read again when its signals change) or a
  `null` from `render` shows the `fallback` text instead. Use it for an action in a reply
  (escalate, confirm).
- **Browser only.** `Markdown` renders nothing on the server (an empty, `aria-busy` root) and
  loads words, about 175 KB of WebAssembly, on its first mount; a finished text is a stream that
  arrived at once. Importing it costs nothing until it renders, so no lazy import is needed.
  words compiles its WebAssembly from bytes: a page with a Content Security Policy needs
  `'wasm-unsafe-eval'` in `script-src`, or the root shows the source text and carries
  `data-markdown-failed`.
- **Server content**: `renderMarkdown(text, options)` from
  `@celados/glaze/primitives/markdown-html` returns the HTML string (raw HTML dropped, unsafe
  URLs rejected) for the page's own root, with no islands and nothing to hydrate:
  `<div {...markdown()} data-markdown="root" innerHTML={html} />` (`markdown` from
  `@celados/glaze/stylex/markdown`). Call it in server code; it loads words when imported.
- The parser is `@pierre/words` (WebAssembly, a DOM patcher with no framework). The unstyled
  renderer is `@celados/glaze/primitives/markdown`, the same props without the look.

## Setup

The installed README's **Downstream package contract** is the setup: Solid consumers
compile Glaze's TSX with their Solid 2 compiler and StyleX with its Vite plugin
(`stylex({ layers })`, `layers` from `@celados/glaze/vite`). Glaze has no React binding. Imports are per module (no root barrel),
one per layer ([the four layers](#the-four-layers)). `@ui-sdk/core` and `@ui-sdk/solid`
are exact peers. Install both at the version in the installed Glaze manifest's `peerDependencies`
and update them together when upgrading Glaze. Rendering Markdown needs `@celados/glaze/markdown.css`
([Markdown](#markdown-and-streamed-replies)). Your own control joins a Glaze `Field`
through `primitives/control-frame` (`ControlFrame`, `FrameAction`, `FrameTick`) with
`stylex/control-frame`. The optional peer `pdfjs-dist` loads only for a PDF in
`FileThumbnail`; a copied pattern brings its own dependencies. Flutter setup is in
[Glaze for Flutter](references/flutter.md).

## Read next

- [UI SDK](references/ui-sdk.md): UI SDK's own skill at the pinned version, the capability map
  from a hard surface to behaviors and sink tiles, opening a tile at the tag, porting it to a
  Glaze primitive, and the Glaze finish. Read it before building anything the catalog lacks.
- [The Glaze System](references/system.md): tokens and theming knobs, type, color,
  density, surfaces, motion, hover/press/focus gating, touch targets, breakpoints, the
  lint plugin, and the UI audit. Read it before writing UI around Glaze components,
  theming an app, or reviewing an app's UI.
- [Drag and drop](references/drag-and-drop.md): UI SDK's reorder, tree and transfer behaviors
  drawn with the `dnd` visuals.
- [Glaze for Flutter](references/flutter.md): the libraries, rill inputs and the change contract,
  and building a surface the package lacks.
