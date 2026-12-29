// The design oracle's element map (docs/site.md#design-oracle): which element of Fluid
// Functionalism's site (the reference, https://www.fluidfunctionalism.com, source
// mickadesign/fluid-functionalism) each element of Glaze's site is held to, and on which pages
// and states. `bun scripts/site-oracle.ts <glaze-url>` measures every pair below.
//
// Selectors: FF's come from its source (Tailwind classes, shadcn/Base UI data attributes,
// roles); Glaze's are semantic (roles, labels, hrefs, landmarks) so they survive a restyle.
// When a chrome rewrite moves an element, update its Glaze selector here, never loosen a check:
// an unmatched Glaze selector is a `missing` failure, an unmatched FF selector breaks the run.
import type { Pair, Scenario } from './types'

const FF_RAIL = 'div[data-slot="sidebar"]:not([data-mobile])'
const FF_PANEL = '[data-site-right-panel] aside'
const FF_COLUMN = 'main div[class*="max-w-[680px]"] >> nth=0'
/** The most sections a demo page holds by heading (`example.s1`…). */
const SECTION_SLOTS = 12

export const pairs: Pair[] = [
	// Rail: the page list, from 1280px on both sites (a sheet under it).
	{
		id: 'rail',
		style: 'box',
		within: 'viewport',
		sel: {
			ff: FF_RAIL,
			glaze: 'aside:has(nav[aria-label="Documentation"])',
		},
		pixels: 'never',
	},
	{
		id: 'rail.search',
		within: 'rail',
		sel: {
			ff: '[data-sidebar="menu-item"]:has([data-sidebar="menu-button"]:has-text("Search"))',
			glaze: 'li:has(> button:has-text("Search"))',
		},
	},
	{
		id: 'rail.keycap',
		within: 'rail.search',
		// One cap: FF's are separate kbds, Glaze's sit in a kbd group.
		sel: { ff: 'kbd >> nth=0', glaze: 'kbd kbd >> nth=0' },
		text: true,
	},
	{
		// The rail's first row: FF's Showcase (its home), Glaze's Sink.
		id: 'rail.top-item',
		within: 'rail',
		sel: { ff: 'a[href="/"]', glaze: 'a[href="/sink"]' },
		text: true,
	},
	{
		// FF's first labeled group is System, Glaze's equivalent is Foundations.
		id: 'rail.group-heading',
		within: 'rail',
		sel: {
			ff: '[data-sidebar="group-label"] >> nth=0',
			glaze: ':text-is("Foundations")',
		},
	},
	{
		id: 'rail.item-active',
		within: 'rail',
		sel: { ff: 'a[href="{path}"]', glaze: 'a[href="{path}"]' },
		text: true,
	},
	{
		id: 'rail.item-idle',
		within: 'rail',
		sel: {
			ff: 'a[href="/docs/accordion"]',
			glaze: 'a[href="/docs/accordion"]',
		},
		text: true,
	},

	// Right panel: the live settings, from 1280px on both sites.
	{
		id: 'panel',
		style: 'box',
		within: 'viewport',
		sel: { ff: FF_PANEL, glaze: 'aside[aria-label="Settings"]' },
		pixels: 'never',
	},
	{
		id: 'panel.header',
		within: 'panel',
		sel: { ff: 'h2 >> nth=0', glaze: 'h2 >> nth=0' },
	},
	{
		// The settings as one sentence of editable words (FF's SettingsSentence).
		id: 'panel.sentence',
		within: 'panel',
		sel: {
			ff: 'div[class*="leading-7"] >> nth=0',
			glaze: '[data-settings-sentence]',
		},
		pixels: 'never',
	},
	{
		// The one word both sentences share by name and value at the oracle's settings.
		id: 'panel.word',
		within: 'panel',
		sel: {
			ff: 'button[aria-label="Size"]',
			glaze: 'button[aria-label="Size"]',
		},
	},
	{
		id: 'panel.word-key',
		within: 'panel.word',
		sel: { ff: 'kbd', glaze: 'kbd' },
		text: true,
	},
	{
		id: 'panel.copy-prompt',
		within: 'panel',
		sel: {
			ff: 'button:has-text("Copy install prompt")',
			glaze: 'button:has-text("Copy install prompt")',
		},
	},
	{
		// The credit line at the panel's foot: FF's author, Glaze's credit to FF and Celados.
		id: 'footer',
		within: 'viewport',
		sel: {
			ff: '[data-site-right-panel] div:has(> p:text-is("Created by"))',
			glaze: 'div:visible:has(> p:has-text("Design:"))',
		},
	},

	// Narrow screens: the bar floating at the bottom, the page you are on on the left and
	// the settings on the right.
	{
		id: 'mobile.page-pill',
		within: 'viewport',
		sel: {
			ff: 'button[aria-label$=", change page"]',
			glaze: 'button[aria-label$=", change page"]',
		},
	},
	{
		id: 'mobile.settings-button',
		within: 'viewport',
		sel: {
			ff: 'button[aria-label="Settings"][aria-haspopup="dialog"]',
			glaze: 'button[aria-label="Settings"][aria-haspopup="dialog"]',
		},
	},

	// The page column and its header.
	{
		id: 'page',
		style: 'box',
		within: 'viewport',
		sel: { ff: FF_COLUMN, glaze: 'main :is(article, header:has(h1)) >> nth=0' },
		pixels: 'never',
	},
	{ id: 'page.title', within: 'page', sel: { ff: 'h1', glaze: 'h1' } },
	{
		id: 'page.description',
		within: 'page',
		sel: { ff: 'p >> nth=0', glaze: 'p >> nth=0' },
	},
	{
		// The button: FF's DocPage makes the link the button, its Introduction and
		// home wrap a button in the link.
		id: 'page.prev',
		within: 'page',
		sel: {
			ff: ':is(a[aria-label^="Previous"]:not(:has(button)), a[aria-label^="Previous"] button) >> nth=0',
			glaze: 'a[aria-label^="Previous"]',
		},
	},
	{
		id: 'page.next',
		within: 'page',
		sel: {
			ff: ':is(a[aria-label^="Next"]:not(:has(button)), a[aria-label^="Next"] button) >> nth=0',
			glaze: 'a[aria-label^="Next"]',
		},
	},
	{
		id: 'page.copy-prompt',
		within: 'page',
		sel: {
			ff: 'button:has-text("Copy prompt")',
			glaze: 'button:has-text("Copy prompt")',
		},
	},

	// Prose.
	{
		id: 'prose.section-heading',
		within: 'page',
		sel: { ff: 'h2:text-is("{section}")', glaze: 'h2:text-is("{section}")' },
		text: true,
	},
	{
		id: 'prose.paragraph',
		within: 'page',
		sel: { ff: 'p:has(code) >> nth=0', glaze: 'p:has(code) >> nth=0' },
	},
	{
		id: 'prose.inline-code',
		within: 'page',
		sel: { ff: 'p code >> nth=0', glaze: 'p code >> nth=0' },
	},

	// The example frame: FF's has a Preview / Code tab bar and an Inspect toggle over a stage.
	{
		id: 'example',
		style: 'box',
		within: 'page',
		sel: {
			ff: '[data-component-preview] >> nth=0',
			glaze: '[data-preview-frame] >> nth=0',
		},
		pixels: 'never',
	},
	{
		// The box holding the tab strip. Glaze's Tabs root is a `display: contents` div between
		// a demo's own toolbar and its tablist (a frame with no bar, Reveal), so the toolbar is
		// the box there.
		id: 'example.tabbar',
		within: 'example',
		sel: {
			ff: 'div:has(> [role="tablist"]) >> nth=0',
			glaze:
				'div:not([data-slot="tabs"]):has(> [role="tablist"]), div:has(> [data-slot="tabs"] > [role="tablist"]) >> nth=0',
		},
	},
	{
		id: 'example.tab-active',
		within: 'example',
		sel: {
			ff: '[role="tab"][aria-selected="true"] >> nth=0',
			glaze: '[role="tab"][aria-selected="true"] >> nth=0',
		},
		text: true,
	},
	{
		id: 'example.inspect',
		within: 'example',
		sel: {
			ff: 'div:has(> [role="switch"]):has-text("Inspect") >> nth=0',
			glaze: 'label:has([role="switch"]):has-text("Inspect") >> nth=0',
		},
	},
	{
		id: 'example.stage',
		within: 'example',
		sel: {
			ff: '[data-preview-stage] >> nth=0',
			glaze: '[data-preview-stage] >> nth=0',
		},
	},
	{
		// Measured with the Code tab selected (the `:code` states). FF pads its <pre>; Glaze pads
		// the box around the highlighter's <pre>.
		id: 'example.code',
		within: 'example',
		sel: { ff: 'pre >> nth=0', glaze: '[data-preview-code] >> nth=0' },
		pixels: 'never',
	},

	// Every example of a demo page, found by its section's heading (`{s1}`, `{s2}`…): the
	// pages whose demos follow FF's are held section by section, not by their first frame.
	...Array.from({ length: SECTION_SLOTS }, (_, i): Pair[] => [
		{
			id: `example.s${i + 1}`,
			style: 'box',
			within: 'page',
			sel: {
				ff: `div:has(> h2:text-is("{s${i + 1}}")) [data-component-preview] >> nth=0`,
				glaze: `section:has(> h2:text-is("{s${i + 1}}")) [data-preview-frame] >> nth=0`,
			},
			pixels: 'never',
		},
		{
			id: `example.s${i + 1}.stage`,
			within: `example.s${i + 1}`,
			sel: {
				ff: '[data-preview-stage] >> nth=0',
				glaze: '[data-preview-stage] >> nth=0',
			},
		},
	]).flat(),

	// A playground's controls (FF's PlaygroundPanel): in the right rail from 1280px, under the
	// preview below it. Its first two rows are a select (every ported playground opens on one)
	// and its first switch row.
	{
		id: 'playground',
		style: 'box',
		within: 'viewport',
		sel: {
			ff: 'div:has(> div > h2:text-is("Playground variant")):visible >> nth=0',
			glaze: 'section[aria-label="Playground controls"]:visible >> nth=0',
		},
		pixels: 'never',
	},
	{
		id: 'playground.title',
		within: 'playground',
		sel: { ff: 'h2', glaze: 'h2' },
		text: true,
	},
	{
		id: 'playground.shuffle',
		within: 'playground',
		sel: {
			ff: 'button[aria-label="Shuffle the playground"]',
			glaze: 'button[aria-label="Shuffle the playground"]',
		},
	},
	{
		id: 'playground.select',
		within: 'playground',
		sel: { ff: '.play-row >> nth=0', glaze: '[data-play-row] >> nth=0' },
	},
	{
		id: 'playground.switch',
		within: 'playground',
		sel: {
			ff: '.play-row:has([role="switch"]) >> nth=0',
			glaze: '[data-play-row]:has([role="switch"]) >> nth=0',
		},
	},

	// API reference.
	{
		id: 'api.table',
		style: 'box',
		within: 'page',
		// The first table of the API section: a demo may draw a table of its own above it
		// (FF's calendar grid is one).
		sel: {
			ff: 'div:has(> h2:text-matches("^API Reference|Props$")) table >> nth=0',
			glaze: 'section:has(> h2:text-is("API reference")) table >> nth=0',
		},
		pixels: 'never',
	},
	{
		id: 'api.head',
		within: 'api.table',
		sel: { ff: 'th >> nth=0', glaze: 'th >> nth=0' },
	},
	{
		id: 'api.cell',
		within: 'api.table',
		// A prop's cell: Glaze's table opens with a full-width note row (the part's
		// description, `colspan`), which FF's has no counterpart for.
		sel: { ff: 'td >> nth=0', glaze: 'td:not([colspan]) >> nth=0' },
	},

	// Home.
	{
		// "Learn more": FF wraps its button in the link.
		id: 'home.docs-link',
		within: 'page',
		sel: {
			ff: 'a[href="/docs"]:has-text("Learn more") button',
			glaze: 'a[href="/docs"]:has-text("Learn more")',
		},
	},
	{
		id: 'home.card',
		style: 'box',
		within: 'viewport',
		sel: {
			ff: 'main div:has(> div a[aria-label^="View "]) >> nth=0',
			glaze: 'main div:has(> div a[aria-label^="View "]) >> nth=0',
		},
		pixels: 'never',
	},
	{
		id: 'home.card-label',
		within: 'home.card',
		sel: {
			ff: 'a[aria-label^="View "]',
			glaze: 'a[aria-label^="View "]',
		},
	},
	// The tiles FF added on 2026-12-18 (bands 14 and 15), each held as a card: its place in
	// the band layout and its frame. The previews are live components (the library's look),
	// so pixels are not compared.
	...(
		[
			['toolbar', 'Toolbar', 'Toolbar'],
			['number-field', 'NumberField', 'NumberInput'],
			['kbd', 'Kbd', 'Kbd'],
			['autocomplete', 'Autocomplete', 'Autocomplete'],
		] as const
	).map(([slug, ff, glaze]): Pair => ({
		id: `home.tile-${slug}`,
		style: 'box',
		within: 'viewport',
		sel: {
			ff: `main div:has(> div > a[aria-label="View ${ff} documentation"])`,
			glaze: `main div:has(> div > a[aria-label="View ${glaze} documentation"])`,
		},
		pixels: 'never',
	})),

	// Changelog.
	{
		id: 'changelog.release-title',
		within: 'page',
		sel: { ff: 'section h3 >> nth=0', glaze: 'section h3 >> nth=0' },
	},
	{
		// The months (Glaze: the releases) as a table of contents in the page's
		// left margin, held at the middle of the view.
		id: 'changelog.toc',
		style: 'box',
		within: 'viewport',
		sel: {
			ff: 'nav[aria-label="Table of contents"]',
			glaze: 'nav[aria-label="Releases"]',
		},
		pixels: 'never',
	},

	// Popups: the panel's select, an example's select.
	{
		id: 'popup',
		style: 'box',
		within: 'viewport',
		sel: {
			ff: '[role="listbox"]:visible >> nth=0',
			glaze: '[role="listbox"]:visible >> nth=0',
		},
	},
	{
		id: 'popup.item',
		within: 'popup',
		sel: { ff: '[role="option"] >> nth=0', glaze: '[role="option"] >> nth=0' },
	},
	{
		id: 'popup.item-selected',
		within: 'popup',
		sel: {
			ff: '[role="option"][aria-selected="true"] >> nth=0',
			glaze: '[role="option"][aria-selected="true"] >> nth=0',
		},
	},

	// The bar's menus: every page under a search field, and the settings.
	{
		id: 'mobile.pages',
		style: 'box',
		within: 'viewport',
		sel: {
			ff: '[role="dialog"][aria-label="Pages"]',
			glaze: '[role="dialog"][aria-label="Pages"]',
		},
		pixels: 'never',
	},
	{
		id: 'mobile.pages-search',
		within: 'mobile.pages',
		sel: {
			ff: 'input[aria-label="Search pages"]',
			glaze: 'input[aria-label="Search pages"]',
		},
	},
	{
		id: 'mobile.pages-item-active',
		within: 'mobile.pages',
		sel: { ff: 'a[href="{path}"]', glaze: 'a[href="{path}"]' },
		text: true,
	},
	{
		id: 'mobile.settings',
		style: 'box',
		within: 'viewport',
		sel: {
			ff: '[role="dialog"][aria-label="Settings"]',
			glaze: '[role="dialog"][aria-label="Settings"]',
		},
		pixels: 'never',
	},
	{
		id: 'mobile.settings-title',
		within: 'mobile.settings',
		sel: { ff: 'h2', glaze: 'h2' },
		text: true,
	},
	{
		id: 'mobile.settings-sentence',
		within: 'mobile.settings',
		sel: {
			ff: 'div[class*="leading-7"] >> nth=0',
			glaze: '[data-settings-sentence]',
		},
		pixels: 'never',
	},
	{
		id: 'mobile.settings-word',
		within: 'mobile.settings',
		sel: {
			ff: 'button[aria-label="Size"]',
			glaze: 'button[aria-label="Size"]',
		},
	},
	{
		id: 'mobile.settings-copy',
		within: 'mobile.settings',
		sel: {
			ff: 'button:has-text("Copy install prompt")',
			glaze: 'button:has-text("Copy install prompt")',
		},
	},

	// ⌘K.
	{
		id: 'command',
		style: 'box',
		within: 'viewport',
		sel: {
			ff: '[role="dialog"]:visible:has(input)',
			glaze: '[role="dialog"]:visible:has(input)',
		},
		pixels: 'never',
	},
	{
		id: 'command.input',
		within: 'command',
		sel: { ff: 'input >> nth=0', glaze: 'input >> nth=0' },
	},
	{
		id: 'command.item',
		within: 'command',
		sel: { ff: '[role="option"] >> nth=0', glaze: '[role="option"] >> nth=0' },
	},
	{
		// The footer's first hint cap (Select ↑).
		id: 'command.keycap',
		within: 'command',
		sel: {
			ff: '[data-slot="command-menu-footer"] kbd >> nth=0',
			glaze: 'div:has(> span:has-text("Close")) kbd >> nth=0',
		},
	},
]

const CHROME = [
	'rail',
	'rail.search',
	'rail.keycap',
	'rail.top-item',
	'rail.group-heading',
	'rail.item-active',
	'rail.item-idle',
	'panel',
	'panel.header',
	'panel.sentence',
	'panel.word',
	'panel.word-key',
	'panel.copy-prompt',
	'footer',
	'mobile.page-pill',
	'mobile.settings-button',
]
const HEADER = [
	'page',
	'page.title',
	'page.description',
	'page.prev',
	'page.next',
]
const EXAMPLE = [
	'example',
	'example.tabbar',
	'example.tab-active',
	'example.inspect',
	'example.stage',
]
const ALL = [1440, 1100, 390]
const same = (path: string) => ({ ff: path, glaze: path })

/** A doc page whose first example is compared: chrome, header, prose, frame. */
const docPage = (
	id: string,
	path: { ff: string; glaze: string },
	section: string,
): Scenario => ({
	id,
	path,
	vars: { section },
	viewports: ALL,
	pairs: [
		...CHROME,
		...HEADER,
		'page.copy-prompt',
		'prose.section-heading',
		...EXAMPLE,
	],
})

const batchB = (): Scenario[] => [
	docPage('dialog', same('/docs/dialog'), 'Basic'),
	docPage('field', same('/docs/field'), 'Form'),
	docPage('fluid-hover', same('/docs/fluid-hover'), 'Blink or glide'),
	docPage('input', same('/docs/input'), 'Basic'),
	docPage('input-message', same('/docs/input-message'), 'Playground'),
	docPage('menu', { ff: '/docs/dropdown', glaze: '/docs/menu' }, 'Playground'),
	docPage('reveal', same('/docs/reveal'), 'Landing'),
	docPage('scrollbars', same('/docs/scrollbars'), 'The problem'),
	docPage('slider', same('/docs/slider'), 'Compact'),
	docPage('surfaces', same('/docs/surfaces'), 'The problem'),
	docPage('thinking-steps', same('/docs/thinking-steps'), 'Basic'),
	docPage('tooltip', same('/docs/tooltip'), 'Basic'),
	docPage('typography', same('/docs/typography'), '5 tweaks'),
]

/**
 * A page whose demos follow FF's (docs/site-demo-departures.md): its header and Installation
 * row, then each section FF and Glaze share, by title, its frame and stage. `ff` is FF's slug
 * when it differs; Glaze-only sections are not listed (FF has nothing to hold them to).
 */
function demoPage(
	slug: string,
	sections: string[],
	options: { ff?: string; api?: boolean; playground?: boolean } = {},
): Scenario {
	if (sections.length > SECTION_SLOTS)
		throw new Error(`${slug}: more than ${SECTION_SLOTS} sections`)
	return {
		id: `demo:${slug}`,
		path: { ff: `/docs/${options.ff ?? slug}`, glaze: `/docs/${slug}` },
		vars: {
			section: sections[0]!,
			...Object.fromEntries(sections.map((title, i) => [`s${i + 1}`, title])),
		},
		viewports: ALL,
		pairs: [
			...HEADER,
			'page.copy-prompt',
			'prose.section-heading',
			// Before the sections: cropping those scrolls the page, and the rail's panel shows
			// only while the playground is on screen.
			...(options.playground
				? [
						'playground',
						'playground.title',
						'playground.shuffle',
						'playground.select',
						'playground.switch',
					]
				: []),
			...sections.flatMap((_, i) => [
				`example.s${i + 1}`,
				`example.s${i + 1}.stage`,
			]),
			...(options.api === false ? [] : ['api.table', 'api.head', 'api.cell']),
		],
	}
}

// Batch A of the demo port (docs/site-demo-departures.md): each page's FF sections.
const DEMO_PAGES: Scenario[] = [
	demoPage('accordion', [
		'Playground',
		'Standalone',
		'Single Expand',
		'Multi Expand',
		'Row highlight',
	]),
	demoPage('badge', ['Solid', 'Dot', 'Ghost', 'Colors']),
	demoPage('banner', [
		'Playground',
		'Statuses',
		'Actions',
		'Fixed',
		'Custom icon',
	]),
	demoPage(
		'breadcrumb',
		[
			'Playground',
			'Basic',
			'With icons',
			'Long step name',
			'Dropdown on a step',
			'Open on click',
			'Collapsed',
			'Collapse on overflow',
			'Expand in place',
			'Custom separator',
			'Framework links',
		],
		{ playground: true },
	),
	demoPage(
		'button',
		[
			'Playground',
			'Variants',
			'With Icons',
			'Keyboard Shortcut',
			'Loading & Disabled',
		],
		{ playground: true },
	),
	demoPage(
		'calendar',
		[
			'Playground',
			'Single',
			'Range',
			'Stacked months',
			'Booked and unavailable',
			'Cell size',
			'Week numbers',
		],
		{ playground: true },
	),
	demoPage(
		'card',
		[
			'Playground',
			'Basic',
			'Grid: 2-D fluid hover',
			'Outlined group',
			'Separated tiles',
			'Fully yours — compose anything',
			'Selected',
		],
		{ playground: true },
	),
	demoPage('carousel', ['Static', 'Autoplay'], { ff: 'carousel-dots' }),
	demoPage('chat-message', ['Conversation', 'Roles', 'Attachments']),
	demoPage('checkbox', ['Basic', 'With a description', 'Invalid and disabled']),
	demoPage('color-picker', [
		'Default',
		'Popover',
		'With Swatches',
		'OKLCH Format',
		'Controlled',
		'Removable Trigger',
	]),
	demoPage('combobox', [
		'Playground',
		'Basic',
		'With icons',
		'Multiple selection',
		'Create from the query',
		'Hide picked rows',
		'Variants',
		'Long list',
		'Error & disabled',
	]),
	demoPage(
		'command',
		[
			'Playground',
			'Basic',
			'Suggestions',
			'Tabs',
			'Filters',
			'Dialog and trigger shortcut',
			'Footer hints',
			'Custom rows',
		],
		{ ff: 'command-menu' },
	),
	demoPage('date-picker', [
		'Playground',
		'Date',
		'Range with presets',
		'Date and time',
		'Booked days',
	]),
	demoPage(
		'patterns/ask-user-questions',
		[
			'Playground',
			'Multiple questions',
			'Multi-select',
			'With other',
			'Free text',
			'Free text validation',
			'Skippable',
			'Chip on left',
			'Stacked layout',
			'Controlled',
		],
		{ ff: 'ask-user-questions', playground: true },
	),
	// FF's pages of 2026-12-18 (FF 80c6f1f).
	// FF's Autocomplete API is the collapsible ApiReferenceTable in an untitled section, which
	// the api pairs' FF selector (a table under an "API Reference" heading) does not reach.
	demoPage(
		'autocomplete',
		[
			'Basic',
			'Inline completion',
			'Async search',
			'Limit',
			'Custom rows',
			'Disabled',
		],
		{ api: false },
	),
	demoPage('kbd', [
		'Key',
		'Combo',
		'In text',
		'On a dark surface',
		'Listen for it',
	]),
	demoPage(
		'number-input',
		[
			'Basic',
			'With Field',
			'Scrub label',
			'Format',
			'Min, max and step',
			'States',
		],
		{ ff: 'number-field' },
	),
	demoPage('toolbar', [
		'Basic',
		'Text buttons and menus',
		'Vertical',
		'Ghost',
		'Disabled items',
	]),
	demoPage('toc', ['Playground', 'Basic', 'Headings'], {
		ff: 'table-of-contents',
		playground: true,
	}),
	demoPage(
		'patterns/input-copy',
		[
			'Basic',
			'With Label',
			'Button Variant',
			'Left Aligned',
			'Disabled',
			'Copy Callback',
		],
		{ ff: 'input-copy' },
	),
	demoPage(
		'patterns/sidebar',
		[
			'Playground',
			'Layouts',
			'Nesting',
			'Actions & badges',
			'Header & footer',
			'Callouts',
			'Resize, collapse & peek',
			'Inside a dialog',
			'No icon rail version?',
			'Functional and perfectly aligned',
		],
		{ ff: 'sidebar', playground: true },
	),
]

/** How many section slots the demo pages fill: the per-slot deviations cover these. */
export const DEMO_SECTIONS = Math.max(
	...DEMO_PAGES.map(
		(page) => page.pairs.filter((pair) => /^example\.s\d+$/.test(pair)).length,
	),
)

export const scenarios: Scenario[] = [
	{
		id: 'home',
		path: same('/'),
		viewports: ALL,
		pairs: [
			...CHROME,
			'page',
			'page.title',
			'page.description',
			'page.next',
			'home.docs-link',
			'home.card',
			'home.card-label',
			'home.tile-toolbar',
			'home.tile-number-field',
			'home.tile-kbd',
			'home.tile-autocomplete',
		],
	},
	{
		id: 'docs',
		path: same('/docs'),
		vars: { section: 'Installation' },
		viewports: ALL,
		pairs: [...CHROME, ...HEADER, 'prose.section-heading'],
	},
	{
		id: 'switch',
		path: same('/docs/switch'),
		vars: { section: 'Basic' },
		viewports: ALL,
		pairs: [
			...CHROME,
			...HEADER,
			'page.copy-prompt',
			'prose.section-heading',
			...EXAMPLE,
			'api.table',
			'api.head',
			'api.cell',
		],
	},
	{
		id: 'switch:code',
		path: same('/docs/switch'),
		viewports: [1440],
		steps: {
			ff: [
				{ click: '[data-component-preview] >> nth=0 >> role=tab[name="Code"]' },
			],
			// The Code tab fetches its highlighted source when it first opens.
			glaze: [
				{ click: 'main [role="tab"]:has-text("Code") >> nth=0' },
				{ waitFor: '[data-preview-code]' },
			],
		},
		pairs: [
			'page',
			'example',
			'example.tabbar',
			'example.tab-active',
			'example.code',
		],
	},
	{
		id: 'motion',
		path: same('/docs/motion'),
		vars: { section: 'Three speeds' },
		viewports: ALL,
		pairs: [
			...CHROME,
			...HEADER,
			'page.copy-prompt',
			'prose.section-heading',
			'prose.paragraph',
			'prose.inline-code',
			...EXAMPLE,
		],
	},
	{
		id: 'select',
		path: same('/docs/select'),
		vars: { section: 'Basic' },
		viewports: ALL,
		pairs: [
			...CHROME,
			...HEADER,
			'page.copy-prompt',
			'prose.section-heading',
			...EXAMPLE,
			'api.table',
		],
	},
	{
		id: 'tabs',
		path: same('/docs/tabs'),
		vars: { section: 'Basic' },
		viewports: ALL,
		pairs: [
			...CHROME,
			...HEADER,
			'page.copy-prompt',
			'prose.section-heading',
			...EXAMPLE,
			'api.table',
			'api.head',
			'api.cell',
		],
	},
	{
		id: 'select:open',
		path: same('/docs/select'),
		viewports: [1440],
		steps: {
			ff: [
				{ click: '[data-preview-stage] >> nth=0 >> button >> nth=0' },
				{ waitFor: '[role="listbox"]:visible' },
			],
			glaze: [
				{ click: 'main article button[aria-haspopup="listbox"] >> nth=0' },
				{ waitFor: '[role="listbox"]:visible' },
			],
		},
		pairs: ['popup', 'popup.item', 'popup.item-selected'],
	},
	{
		id: 'changelog',
		path: { ff: '/changelog', glaze: '/docs/changelog' },
		viewports: ALL,
		pairs: [...CHROME, ...HEADER, 'changelog.release-title', 'changelog.toc'],
	},
	{
		// The right panel with a select open: the Radius row on both (Glaze's Shape setting).
		id: 'panel:select',
		path: same('/docs/switch'),
		viewports: [1440],
		steps: {
			ff: [
				{
					click: `${FF_PANEL} button[aria-label="Radius"]`,
				},
				{ waitFor: '[role="listbox"]:visible' },
			],
			glaze: [
				{ click: 'aside[aria-label="Settings"] button[aria-label="Radius"]' },
				{ waitFor: '[role="listbox"]:visible' },
			],
		},
		pairs: ['panel', 'popup', 'popup.item', 'popup.item-selected'],
	},
	{
		id: 'mobile:pages',
		path: same('/docs/switch'),
		viewports: [1100, 390],
		steps: {
			ff: [
				{ click: 'button[aria-label$=", change page"]' },
				{ waitFor: '[role="dialog"][aria-label="Pages"]' },
			],
			glaze: [
				{ click: 'button[aria-label$=", change page"]' },
				{ waitFor: '[role="dialog"][aria-label="Pages"]' },
			],
		},
		pairs: [
			'mobile.page-pill',
			'mobile.pages',
			'mobile.pages-search',
			'mobile.pages-item-active',
		],
	},
	{
		id: 'mobile:settings',
		path: same('/docs/switch'),
		viewports: [1100, 390],
		steps: {
			ff: [
				{ click: 'button[aria-label="Settings"][aria-haspopup="dialog"]' },
				{ waitFor: '[role="dialog"][aria-label="Settings"]' },
			],
			glaze: [
				{ click: 'button[aria-label="Settings"][aria-haspopup="dialog"]' },
				{ waitFor: '[role="dialog"][aria-label="Settings"]' },
			],
		},
		pairs: [
			'mobile.settings-button',
			'mobile.settings',
			'mobile.settings-title',
			'mobile.settings-sentence',
			'mobile.settings-word',
			'mobile.settings-copy',
		],
	},
	{
		id: 'command',
		path: same('/docs/switch'),
		viewports: ALL,
		steps: {
			ff: [
				{ press: 'ControlOrMeta+k' },
				{ waitFor: '[role="dialog"]:visible input' },
			],
			glaze: [
				{ press: 'ControlOrMeta+k' },
				{ waitFor: '[role="dialog"]:visible input' },
			],
		},
		pairs: ['command', 'command.input', 'command.item', 'command.keycap'],
	},
	...batchB(),
	...DEMO_PAGES,
]
