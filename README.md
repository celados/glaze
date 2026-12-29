---
type: Guide
title: Glaze component system
description: >
  Fluid Functionalism's components for Solid 2 on UI SDK and StyleX, in four public layers.
---

# Glaze

Glaze is two things ([library and patterns](docs/architecture.md#library-and-patterns)):

- **The library**, `@celados/glaze`: Fluid Functionalism's components built on
  [UI SDK](https://github.com/vercel-labs/ui) (`@ui-sdk/solid`) and StyleX, published as four
  layers an app can use on their own, plus tokens and themes. Apps import it; Glaze keeps it
  stable.
- **[Patterns](#patterns)**, `patterns/` in this repository: blocks, screens, expressive effects
  and an agent-interface kit to copy into an app and adapt. They are not published.

```sh
bun install --frozen-lockfile
bun run storybook            # http://127.0.0.1:6010
bun run test                 # semantic e2e on Storybook stories
bun run verify:consumers     # the packed package in fresh apps
```

Storybook is the component browser: every component state is a story, with a
theme/shape/size/brand/preset toolbar ([Storybook](docs/storybook.md)); the
[live Storybook](https://ui.celados.com) is deployed from `main`
([publishing](docs/publishing.md)). The [documentation index](docs/README.md) covers
architecture, provenance and maintenance.

# Public surface

Four layers, each usable without the one above it
([architecture](docs/architecture.md)):

| Layer          | Import                             | What it is                                                                                                  |
| -------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **Components** | `@celados/glaze/<name>`            | Pre-bound compositions, what an app uses day to day: `<Switch label="Wi-Fi" />`                             |
| **Primitives** | `@celados/glaze/primitives/<name>` | UI SDK's components re-exported, plus Glaze's own (`control-frame`, ...): behavior, no look                 |
| **Style**      | `@celados/glaze/stylex/<name>`     | Each component's style functions, one per part, returning spreadable `{ class, style }` (`style` an object) |
| **Motion**     | `@celados/glaze/motion/<name>`     | JavaScript motion: `create<Name>()` returns handlers to spread, `attach<Name>(el)` returns its cleanup      |

`motion/*` is an explicit list: `aspect-ratio`, `banner`, `card-group`, `chat-message`, `dnd`,
`fluid-hover`, `group`, `nav-menu`, `slider`, `switch`, `table`, `thinking-indicator`,
`thinking-steps`. `@celados/glaze/motion` is the Solid `ref={motion(attach)}` helper that runs an
attachment while the element is mounted, and `@celados/glaze/springs` the spring tiers as data.
State motion (open, close, checked, hover, press) is CSS inside the style functions, on UI SDK's
`data-starting-style` / `data-ending-style` and state attributes; JavaScript never owns presence.
`@celados/glaze/stylex/compose` holds the helpers the components are built from (`toSolid`,
`withStyleX`, `chain`).

The rest of the package:

| Subpath                        | Contract                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------- |
| `@celados/glaze/tokens.stylex` | Compiler-resolvable foundation tokens and constants                             |
| `@celados/glaze/tokens/*`      | Stock themes, one module per group ([theming](docs/theming.md))                 |
| `@celados/glaze/tokens`        | Tokens and themes for ordinary TypeScript imports, `colorStyles`, `motionTheme` |
| `@celados/glaze/vite`          | Node-loadable `layers`, `viteOptions(rootDir, options?)`                        |
| `@celados/glaze/lint`          | ESLint/Oxlint plugin `glaze-stylex`: StyleX authoring and composition rules     |
| `@celados/glaze/touch`         | `touch.target` / `.row` / `.cell`: 44px coarse targets                          |
| `@celados/glaze/reset.css`     | Document reset; loads no font or other asset                                    |
| `@celados/glaze/reveal.css`    | Page reveals (FF Reveal) as plain CSS classes; loads no font or other asset     |
| `@celados/glaze/markdown.css`  | The look of `@celados/glaze/markdown` (streamed Markdown) over Glaze's tokens   |

There is no root barrel. TS/TSX and StyleX source are the publication format; the app's
compiler owns the final ESM and CSS. Do not run the modules directly in Node.js or compile them
with a non-Solid JSX transform. TypeScript uses `jsx: "preserve"`,
`jsxImportSource: "@solidjs/web"` and `moduleResolution: "Bundler"`.

## A component or the layers

Use the component when its look and structure fit. Its props are UI SDK's for that component,
verbatim, with Glaze's data props (`label`, `icon`, `description`), `size`, `color` and `styles`
on top; `render` swaps the host element. When the structure does not fit, compose the same
layers yourself: every component is written from the public layers alone, so a composition
behaves and looks the same. The Switch component, composed by hand:

```tsx
import { createSwitchDrag } from '@celados/glaze/motion/switch'
import { Switch, SwitchThumb } from '@celados/glaze/primitives/switch'
import { switchStyle } from '@celados/glaze/stylex/switch'

export function WifiSwitch() {
	const drag = createSwitchDrag()
	const sw = switchStyle({ color: 'success' })
	return (
		<label {...sw.row()} {...drag}>
			<Switch {...sw.track()} defaultChecked>
				<SwitchThumb {...sw.thumb()} />
			</Switch>
			<span {...sw.label()}>Wi-Fi</span>
		</label>
	)
}
```

A style function's options choose the variant; the app's StyleX styles are its arguments,
merged last so they win (`button({ variant: 'link' }, my.wide)`). Never append a `class` after
the spread to override. Each module documents the structure its selectors assume.

# Migrating to Glaze 1.0.0

- From **0.33.x**, follow the [downstream migration guide](docs/ui-sdk-migration/downstream-migration.md) for dependencies, the codemod and behavior changes.
- From **1.0.0-beta.x**, apply the [dependency pins](docs/ui-sdk-migration/downstream-migration.md#1-dependencies) and check [section 7](docs/ui-sdk-migration/downstream-migration.md#7-breaking-changes-since-100-beta24) for changes since beta.24.

# Downstream package contract

The `@celados` packages are on a registry of their own; installing needs no account:

```sh
# .npmrc
@celados:registry=https://npm.celados.com
```

**Solid.** Glaze's Solid peers are a range, `solid-js` and `@solidjs/web` `^2.0.6` (stable Solid 2;
UI SDK needs `^2.0.0`). Glaze is built and tested against the version in its `devDependencies`
(2.0.6, shown below), and the packed start consumer pins the same versions. Solid core, web and
signals must resolve to one version inside the app: with pnpm 11+, pin them in
`pnpm-workspace.yaml` (bun/npm: `overrides` in `package.json`):

```yaml
overrides:
  '@solidjs/signals': 2.0.6
  '@solidjs/compiler': 2.0.5
  '@solidjs/babel-plugin': 2.0.5
  '@stylexjs/stylex': npm:@celados/stylex@0.19.1-celados.1
```

**UI SDK.** Glaze requires the app to install official `@ui-sdk/core` and `@ui-sdk/solid`
as exact `0.1.0-beta.26` peers. Free-form content and some copy-in patterns use parts from
`@ui-sdk/solid/<name>` with `@celados/glaze/stylex/<name>`. If an app asks for `0.1.0-beta.24`,
pnpm with `--strict-peer-dependencies` reports `ERR_PNPM_PEER_DEP_ISSUES` for both packages.
Glaze upgrades the two pins together in a release through the
[upstream-sync runbook](docs/ui-sdk-migration/upgrade.md).

**StyleX** is Celados' build of it, under its own name:
`@celados/stylex` is upstream 0.19.1 with the
`stylex.attrs()` custom-property fix ([facebook/stylex#1711](https://github.com/facebook/stylex/pull/1711)),
and `@celados/stylex-unplugin` adds minification of the StyleX CSS in production builds. The app
overrides `@stylexjs/stylex` to the same alias (above) so every package shares one runtime, and
declares it as its own direct dependency.

```sh
pnpm add --save-exact @celados/glaze solid-js@2.0.6 @solidjs/web@2.0.6
pnpm add --save-exact @ui-sdk/core@0.1.0-beta.26 @ui-sdk/solid@0.1.0-beta.26
pnpm add -D --save-exact @solidjs/vite-plugin@3.0.1
pnpm add @stylexjs/stylex@npm:@celados/stylex@0.19.1-celados.1
pnpm add -D @stylexjs/unplugin@npm:@celados/stylex-unplugin@0.19.1-celados.1
```

```ts
// vite.config.ts
import { viteOptions } from '@celados/glaze/vite'
import solid from '@solidjs/vite-plugin'
import stylex from '@stylexjs/unplugin'
import { defineConfig } from 'vite'

export default defineConfig({
	plugins: [stylex.vite(viteOptions(import.meta.dirname)), solid()],
	resolve: { dedupe: ['solid-js', '@solidjs/web'] },
	// Keep UI SDK out of dev pre-bundling: a deep import (`@ui-sdk/core/pagination`,
	// re-exported by Glaze) bundled apart from `@ui-sdk/solid` gets its own copy of
	// core's kernel, and every part then fails on a foreign store.
	optimizeDeps: { exclude: ['@ui-sdk/core', '@ui-sdk/solid'] },
})
```

```tsx
import { Switch } from '@celados/glaze/switch'
import { themes } from '@celados/glaze/tokens/themes.stylex'
import * as stylex from '@stylexjs/stylex'

// The root entry
import '@celados/glaze/reset.css'
import '@fontsource-variable/inter/opsz.css' // the app loads the font, see Fonts

;<body {...stylex.props(...themes.system)}>
	<Switch label="Notifications" />
</body>
```

`viteOptions` takes the app's absolute root directory and supplies the reset-first layer order,
CommonJS module resolution, Lightning CSS's `Features.LightDark` exclusion (themes select
`color-scheme` through tokens, so `light-dark()` stays native; keep the exclusion when extending
`lightningcssOptions`) and `propertyValidationMode: 'throw'` (an invalid StyleX property or value
fails the build). `layers` is exported for other StyleX integrations. When the built CSS is
mounted only inside shadow roots (an extension's overlay), pass
`viteOptions(root, { shadowRoot: true })`: token defaults then also land on `:host`; other
Lightning CSS pipelines can use the exported `shadowHostVisitor`.

Import tokens with the `.stylex` suffix in StyleX files: the compiler checks the suffix before
the export map.

**Popups in client-rendered shells.** UI SDK mounts popup content in place by default. When
the shell can attach its view after Solid has rendered it, pass a connected element in the
same theme to the popup content's `container`, for example
`<SelectContent container={frameElement} />`. UI SDK beta.26 checks for a disconnected popup
only once after bind. A view that connects later can show an open list in document flow,
without positioning or dismissal. The packed consumer exercises the connected host with a
staged view. [UI SDK reproduction](docs/ui-sdk-migration/upstream/popup-late-connection.issue.md)

**SSR and tests.** Keep Glaze source in Vite's transform pipeline with
`ssr: { noExternal: [/@celados\//] }`; Vitest needs
`test: { server: { deps: { inline: [/@celados\//] } } }`. In dev the unplugin injects its CSS
only through `transformIndexHtml`, which an SSR shell (Solid start mode's `Document`) never
passes, so link it from the shell when `import.meta.env.DEV` (prepend the Vite base for subpath
hosting):

```tsx
{
	import.meta.env.DEV && (
		<>
			<link rel="stylesheet" href="/virtual:stylex.css" />
			<script type="module" src="/@id/virtual:stylex:runtime" />
		</>
	)
}
```

### Lint

`@celados/glaze/lint` is the `glaze-stylex` plugin. Enable all its rules in one line, so a rule
added in a later release is on after you upgrade:

```ts
// @celados/harness 0.2 (vite.config.ts): the `glaze()` preset loads the plugin
// and turns every rule on for `files` (`exclude` narrows it)
import { glaze } from '@celados/glaze/lint'
import { harness } from '@celados/harness'

export default defineConfig({ ...harness(glaze({ files: ['src/**'] })) })
```

```ts
// Plain Oxlint / vite-plus `lint`: spread the rules
import { recommendedRules } from '@celados/glaze/lint'

lint: { jsPlugins: ['@celados/glaze/lint'], rules: { ...recommendedRules } }
```

```js
// ESLint flat config
import glaze from '@celados/glaze/lint'

export default [glaze.configs.recommended]
```

The rules pick their targets by code shape, not path; narrow them with `overrides`.
`no-raw-props-spread` is the one every Solid app wants first: a JSX spread of a raw
`stylex.props(...)` writes `className` as a plain attribute, so the class never applies and the
type checker stays green; spread `toSolid(stylex.props(...))` (`@celados/glaze/stylex/compose`)
or `stylex.attrs(...)`.

### Solid start mode on Cloudflare Workers

The supported shape: `@solidjs/vite-plugin` start mode with `ssr: true` and `@cloudflare/vite-plugin`
owning the `ssr` environment. `bun run verify:start-consumer` builds
[verification/start](verification/start) from the packed tarball that way and fails on unserved
or mis-layered CSS, an unstyled server-rendered class or a hydration error. Beyond the setup
above:

- Put `cloudflare({ viteEnvironment: { name: 'ssr' } })` before `stylex.vite(viteOptions(root))`
  and `solid({ start, ssr: true })`. App layers that StyleX must win over go in
  `useCSSLayers.before` after Glaze's `layers.before`.
- Import stylesheets as side effects, never as `?url` links: start mode links each chunk's CSS
  from the client manifest.
- Pin StyleX's sheet with `cssInjectionTarget` in **both** builds (the client entry chunk,
  `virtual_solid-ssr-entry-client`, and the SSR handler, `virtual_solid-ssr-handler-impl`);
  unpinned, it lands in a route's CSS.
  [`tooling/stylex-entry-css.ts`](verification/start/tooling/stylex-entry-css.ts) pins both.
- Apply the theme to `<body>` in the Document, so portaled overlays inherit it.

### Reveal

`@celados/glaze/reveal.css` is Fluid Functionalism's
[Reveal](https://www.fluidfunctionalism.com/docs/reveal) as plain CSS with FF's class names:
`reveal-landing`, `reveal-landing-subtle`, `reveal-product`, `reveal-product-subtle`,
`reveal-scroll`, `reveal-swap` and `reveal-items` on a container. Import it once beside the
reset; it is opt-in and unlayered and needs no StyleX plugin. `skeleton()`
(`@celados/glaze/stylex/skeleton`) marks the placeholder a reveal waits on. Reduced motion keeps
the fades only. Stories: Fluid/Reveal. Generated from `src/reveal/presets.ts`
(`bun run reveal:generate`).

### Fonts

Glaze ships no font file and loads none. `font.sans` defaults to
`'Inter Variable', 'Inter', system-ui, sans-serif`, the family
[`@fontsource-variable/inter`](https://fontsource.org/fonts/inter) registers; the app installs
it and imports `@fontsource-variable/inter/opsz.css` once in its root. Use `opsz.css`: Glaze's
weight pairs (`font.normal/semibold/bold`, Fluid Functionalism's) carry an `opsz` value that
keeps advance width nearly constant while weight animates. Another family is a root theme,
`createTheme(font, { sans, mono, normal, semibold, bold })`, with pairs calibrated for its axes
([theming](docs/theming.md)).

### Markdown: browser and server

`@celados/glaze/markdown` and `primitives/markdown` render in the browser only: the server sends
an empty `aria-busy` root, and the first mount loads `@pierre/words` (about 175 KB of
WebAssembly) with a dynamic import. Importing them adds nothing to the entry and needs no lazy
import. words compiles its WebAssembly from bytes, so a page with a Content Security Policy needs
`'wasm-unsafe-eval'` in `script-src` where Markdown renders; without it the root shows the source
text and carries `data-markdown-failed`.

Server content (an article, docs) uses `renderMarkdown(text, options)` from
`@celados/glaze/primitives/markdown-html`: an HTML string for the page's own
`[data-markdown="root"]` element, rendered once and cached, with nothing to hydrate. Import it from
server code only (workerd included); it loads words when imported.

### Optional peers and checks

`pdfjs-dist` is needed only by `FileThumbnail` to preview a PDF's first page; it is loaded with a
dynamic import, so an app without it type-checks and builds. A copied [pattern](#patterns) brings
its own dependencies.

`bun run verify:consumers` packs the checkout and verifies, in fresh Bun apps with the isolated
linker, the public exports, theme compilation, a single Glaze installation and the styled Solid
consumer in Chrome; `verify:start-consumer` checks the start shape. The release workflow runs
them on the release tarball before publishing.

# Theming

Every visual decision a theme may change is a token in `@celados/glaze/tokens.stylex`; stock
themes come one module per group, so an app pays only for what it applies. Spread one bundle per
group on the document root (popups portal under `<body>`), or on any subtree to retheme only it:

```tsx
import * as violet from '@celados/glaze/tokens/brands/violet.stylex'
import { sizes } from '@celados/glaze/tokens/sizes.stylex'
import { themes } from '@celados/glaze/tokens/themes.stylex'
import * as stylex from '@stylexjs/stylex'

const root = stylex.attrs(...themes.system, ...violet.system, ...sizes.compact)
```

The groups (colors, brand, status, shape, size, scaling, space and type, font, motion), the
stock themes, an app's own brand or neutrals, app tokens and per-component `color` are in
[theming](docs/theming.md).

# Build with an agent

The [Glaze skill](skills/glaze/SKILL.md) routes from a product need to a component, to the
layers to compose, or to the UI SDK behaviors and sink tiles a surface the catalog lacks is built
from, and to the file and type that hold its props. It covers Glaze for Flutter too. Install it in a consuming
project with the team's skill manager:

```sh
skill add "{ repo: 'gh:celados/glaze/skills/glaze' }"
```

The same `skills/glaze` directory ships in the npm package. Maintainers keep each module's
one-line purpose in `scripts/discovery-groups.json`, options in the props type's JSDoc, and run
`bun run skill:generate`; `bunx vp run skill:check` (CI) rejects a stale catalog.

# Patterns

`patterns/` is copy-in source, not package exports: `blocks/` (product compositions),
`screens/` (whole pages), `effects/` (expressive controls and motion effects) and `agents/` (the
chat and agent kit). Browse them under `Patterns/*` in [Storybook](https://ui.celados.com), copy
the folder with the `patterns/shared/` helpers it imports, and add the dependencies it imports.
Patterns reach Glaze only through `@celados/glaze/*`, so the copy compiles unchanged; from then
on it is the app's code ([library and patterns](docs/architecture.md#library-and-patterns)).
