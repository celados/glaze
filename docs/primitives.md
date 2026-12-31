# Primitives

UI SDK (`@ui-sdk/solid` and `@ui-sdk/core`, declared as `peerDependencies`) is the unstyled primitive layer for standard widgets (behavior, accessibility, the root and parts model). Both Glaze's styled components and downstream apps import UI SDK entries directly from `@ui-sdk/solid/<name>` (and `@ui-sdk/core` / `@ui-sdk/core/testing` when building custom primitives).

`src/primitives/` holds **only Glaze's own primitives**, published as `@celados/glaze/primitives/<name>`:

- `icon` (`icon.ts`)
- `control-frame` (`control-frame.tsx`)
- `lightbox` (`lightbox.tsx`)
- `chart` (`chart.tsx`)
- `markdown` (`markdown.tsx`) & `markdown-html` (`markdown-html.ts`)
- `toc` (`toc.ts`)

Rules:

- A module in `src/primitives/` adds no StyleX, no Glaze styles and no motion. It is what an app uses when composing behavior with Glaze's `stylex/*` and `motion/*` layers.
- Do not add thin pass-through re-export wrappers for `@ui-sdk/*` entries here; consumers import `@ui-sdk/solid/<name>` directly so there is one single instance of UI SDK context across Glaze and the app.

Glaze's own primitives go here in two cases:

- **A primitive UI SDK does not have.** Build it as UI SDK builds its own: read
  `node_modules/@ui-sdk/core/skills/ui-sdk/references/create-component.md` and
  `node_modules/@ui-sdk/solid/docs/custom-parts.md`; same model (root and parts, `x` /
  `defaultX` / `onXChange(next, details)`, `render`, a controller, boolean state attributes).
- **A UI SDK primitive Glaze replaces.** Only with a measured defect that cannot wait for upstream;
  keep UI SDK's API so the styled component does not change, and file the upstream issue.

Glaze's own primitives so far: `icon` (the
`IconComponent` glyph contract a component's `icon` prop takes), `lightbox` (a fullscreen image
viewer that morphs from its trigger: native-scroll swipe, mouse-wheel paging, pinch / wheel / double-tap zoom, pull to
dismiss, a scroll-linked thumbnail strip; ported from ramka, implementation in `src/lightbox/`,
[provenance](provenance.md#ramka), demo Components/Lightbox) and `control-frame`
(`ControlFrame`, `FrameAction` on UI SDK's button, `FrameTick`, `FieldFrameContext`: the box a
control inside a Field draws, so an app's own control joins a Glaze `Field`; its look is
`stylex/control-frame`) and `toc` (FF's TableOfContents behavior, UI SDK has no scroll spy:
`createToc`, the one spy and the click that scrolls a heading to its `scroll-margin-top`, with
the view found rather than passed; `createHeadings`, a container's headings kept in step; both
accessor-in, accessor-out and SSR-safe; [toc](fluid-port/toc.md)). A `.tsx` primitive needs its own `package.json` export entry beside the
`./primitives/*` wildcard.

A blocking UI SDK defect is filed upstream, with a draft in `docs/ui-sdk-migration/upstream/` and the
smallest workaround naming the issue ([backlog](ui-sdk-migration/backlog.md)); replacing the primitive
is the last resort.
