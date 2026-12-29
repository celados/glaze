import { dependencies, version } from '@celados/glaze/package.json'

import type { Settings } from '../../gateway/src/settings'
import type { PageEntry } from '../content/pages'
import type { DocPageData } from '../content/types'

import { sdkHref } from './links'
import { valueLabel } from './setting-rows'

/** The site's origin, for the links an agent follows. */
const SITE = 'https://ui.celados.com'

const camel = (id: string) =>
	id.replace(/-(\w)/g, (_, c: string) => c.toUpperCase())

/**
 * The theme the visitor set in the panel, as the root spread an app applies:
 * one bundle per group, imported from its own module so the app pays only for
 * the themes it uses.
 */
function themeCode(settings: Settings): string {
	const mode = settings.mode
	const imports: string[] = []
	const spread: string[] = []
	if (settings.gray === 'neutral') {
		imports.push(`import { themes } from '@celados/glaze/tokens/themes.stylex'`)
		spread.push(`...themes.${mode}`)
	} else {
		const name = camel(settings.gray)
		imports.push(
			`import * as ${name} from '@celados/glaze/tokens/grays/${settings.gray}.stylex'`,
		)
		spread.push(`...${name}.${mode}`)
	}
	if (settings.brand !== 'default') {
		const name = camel(settings.brand)
		imports.push(
			`import * as ${name} from '@celados/glaze/tokens/brands/${settings.brand}.stylex'`,
		)
		spread.push(`...${name}.${mode}`)
	}
	if (settings.shape !== 'rounded') {
		imports.push(`import { shapes } from '@celados/glaze/tokens/shapes.stylex'`)
		spread.push(`...shapes.${settings.shape}`)
	}
	if (settings.size !== 'default') {
		imports.push(`import { sizes } from '@celados/glaze/tokens/sizes.stylex'`)
		spread.push(`...sizes.${settings.size}`)
	}
	if (settings.scaling !== '100%') {
		imports.push(
			`import { scalings } from '@celados/glaze/tokens/scaling.stylex'`,
		)
		spread.push(`...scalings['${settings.scaling}']`)
	}
	return [
		...imports,
		`import * as stylex from '@stylexjs/stylex'`,
		'',
		`const theme = stylex.props(${spread.join(', ')})`,
		'// <body {...theme}>: on the document root, so portaled popups inherit it',
	].join('\n')
}

/** The settings in words, for the prompt's first line. */
function describe(settings: Settings): string {
	return [
		`${settings.mode} mode`,
		`${settings.brand} brand`,
		`${settings.gray} gray`,
		`${settings.shape} radius`,
		`${settings.size} size`,
		`${settings.scaling} scaling`,
	].join(', ')
}

/**
 * The settings as the panel's sentence reads them (settings-sentence.tsx, word
 * for word): the install prompt's first line.
 */
function settingsSentence(settings: Settings): string {
	const word = (value: string) => valueLabel(value).toLowerCase()
	return (
		`Set up Glaze in a Solid app with a ${word(settings.mode)} theme, ` +
		`${word(settings.brand)} accents, ${word(settings.gray)} grays, ` +
		`${word(settings.shape)} corners at ${word(settings.size)} size and ` +
		`${settings.scaling} scaling.`
	)
}

/**
 * Steps 1–4 of every prompt: the registry, the packages, the Vite setup of the
 * README's downstream contract, and the theme set in the panel on the root.
 */
function setupSteps(settings: Settings): string {
	return `1. Registry: @celados packages come from https://npm.celados.com. Add it for the @celados scope (bunfig.toml [install.scopes] or .npmrc) before installing; it needs no account.

2. Install Glaze, its peers and Celados' StyleX compiler (one version everywhere):
bun add @celados/glaze@${version} solid-js @solidjs/web @ui-sdk/core @ui-sdk/solid @fontsource-variable/inter
bun add @stylexjs/stylex@${dependencies['@stylexjs/stylex']}
bun add -d @solidjs/vite-plugin
Pin @stylexjs/stylex to the same alias in package.json "overrides", and keep solid-js, @solidjs/web and @solidjs/signals at one version.

3. vite.config.ts:
import { layers } from '@celados/glaze/vite'
import solid from '@solidjs/vite-plugin'
import { stylex } from '@stylexjs/stylex/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [stylex({ layers }), solid()],
  resolve: { dedupe: ['solid-js', '@solidjs/web'] },
  optimizeDeps: { exclude: ['@ui-sdk/core', '@ui-sdk/solid'] },
})

4. In the root entry, import '@celados/glaze/reset.css', '@stylexjs/stylex/sheet.css' and '@fontsource-variable/inter/opsz.css' once, and apply this theme on the document root:
${themeCode(settings)}`
}

const SKILL_LINE =
	"Build with Glaze's skill: read node_modules/@celados/glaze/skills/glaze/SKILL.md before choosing or composing a component (each component is its own module: import { Switch } from '@celados/glaze/switch')."

/**
 * The text behind "Copy install prompt": a self-contained brief a visitor
 * pastes into a coding agent. It opens with the settings sentence, word for
 * word as the panel shows it (FF's starter prompt does the same), installs Glaze into a Solid 2 app (the
 * package, its peers, the StyleX and Vite setup of the README's downstream
 * contract), points the agent at the Glaze skill and llms.txt, and applies the
 * theme set in the right panel. The prompt follows the settings live.
 */
export function buildInstallPrompt(settings: Settings): string {
	return `${settingsSentence(settings)}
Glaze (@celados/glaze) is the Solid 2 component library on ${SITE}; install it in my app with that theme.

${setupSteps(settings)}

5. ${SKILL_LINE} Every docs page has a Markdown twin; ${SITE}/llms.txt lists them.

Docs: ${SITE}/docs`
}

/** One API part as prompt lines: Glaze's props, then where the rest are. */
function propLines(data: DocPageData): string[] {
	return (data.api ?? []).flatMap((part) => [
		...part.props.map(
			(prop) =>
				`- ${part.name} ${prop.name}: ${prop.type}${prop.default ? ` = ${prop.default}` : ''}. ${prop.description}`,
		),
		...(part.sdk
			? [`- ${part.name}: every other prop is UI SDK's, ${sdkHref(part.sdk)}`]
			: []),
	])
}

/**
 * The text behind a doc page's "Copy prompt" (FF's per-page Installation):
 * the install prompt scoped to one page. It names the module to import,
 * carries the page's first example as the usage and its API table as the
 * props, and keeps the setup steps for an app without Glaze yet.
 */
export function buildPagePrompt(
	settings: Settings,
	page: Pick<PageEntry, 'slug' | 'href' | 'title' | 'description' | 'module'>,
	data: DocPageData,
): string {
	const what = page.module
		? `Glaze's ${page.title} (import from '@celados/glaze/${page.module}')`
		: `Glaze's ${page.title}`
	const usage = data.sections.find((section) => section.example)?.example
	const props = propLines(data)
	const lines = [
		`Add ${what} to my Solid 2 app. ${page.description}`,
		'',
		`If Glaze is not installed yet, set it up first, themed as I set it on ${SITE} (${describe(settings)}):`,
		'',
		setupSteps(settings),
	]
	if (usage) lines.push('', 'Usage:', usage.code.source.trim())
	if (props.length) lines.push('', 'Props:', ...props)
	lines.push(
		'',
		SKILL_LINE,
		`Docs: ${SITE}${page.href} (Markdown: ${SITE}${page.href}.md)`,
	)
	return lines.join('\n')
}
