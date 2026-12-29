// Declared deviations from Fluid Functionalism's site (docs/site.md#design-oracle). Every
// entry is a decided difference with its reason; a check that differs and matches no entry
// fails the oracle. Never add an entry to turn a run green: a drift is fixed in `site/`, and
// a new entry needs the decision it rests on (docs/site.md, the owner's call) in `reason`.
import type { Deviation } from './types'

import { DEMO_SECTIONS } from './pairs'

// Reasons shared by several pairs of the doc-page template (site/src/components/preview.tsx,
// doc-page.tsx, prose.tsx, api-table.tsx).
const SECTION_FLOW =
	"Page content above the element differs by decision, so its offset in the page does: Glaze's sections open with text on Glaze's own API where FF's often open straight on the frame, and the intro is Glaze's own."
const API_CONTENT =
	"The API reference is Glaze's own surface (docs/site.md, API reference): the props Glaze adds or re-defaults, longer descriptions, one row per part linking UI SDK's page for the rest, and a component's parts grouped in one table; so its columns, rows and height differ from FF's React props table while cells keep FF's look (13/20, 8×12 padding, rules)."

const GLIDE_PLAYBACK =
	"FF's Glide frame carries a play/pause button in its bar (40px, which grows the bar to 65px) that runs scripted fake cursors through the demo. Glaze ports the demo, not the scripted cursors (reported as a limit of the demo batch), so its frame has no button and the bar keeps 61px; everything in and under the bar moves with it."
const HEADING_FONT =
	"FF's first Typography frame is its Heading font demo (Inter / Geist Serif / Custom), which switches the docs' heading font and is drawn without the frame's bar (`hideHeader`), its own tab strip at the top; Glaze has no heading-font setting (reported as a limit), so the pair compares FF's bare tab strip with the bar of Glaze's first frame (The no-gos) and a different first demo."
const STAGE_GAP =
	"An example is a paste-able module (docs/site.md, Examples) that may return several elements, so the stage lays them out 12px apart; FF's demos are one wrapper each and its stage has no gap."
const DEMO_PIXELS =
	"A demo paints the library's components as shipped (docs/site.md): Glaze's glyphs are Lucide's (see ICONS), and art FF draws from its own assets (the card banners, the chat attachment) is Glaze's own SVG. The scenario, data and wording are FF's (docs/site-demo-departures.md); the report shows each stage's share of differing pixels."
const COMPONENT =
	"The demo renders the library component as shipped (docs/site.md); this measure is the library's design, not the page's, and is listed for the library in the batch report."

// Reasons shared by the chrome (the rail, the right panel, the floating bar, the page header,
// ⌘K, the home hero): site/src/components/shell.tsx, rail-nav.tsx, settings-panel.tsx,
// settings-sentence.tsx, mobile-nav.tsx, page-heading.tsx, search.tsx (docs/site.md#chrome-ported-from-ff-accepted-against-ff).
const SINK_ROW =
	"The rail's first row is Glaze's Sink (/sink) in the slot of FF's Showcase: Glaze's page is UI SDK's sink of working tiles and carries its name, where FF's Showcase is FF's home."
const RAIL_GROUPS =
	"Glaze's rail groups are its own (docs/site.md, Skeleton: Foundations and the discovery groups of scripts/discovery-groups.json, not FF's System and Components), so a given page sits at another place in the list."
const SETTINGS_SENTENCE =
	"The sentence holds Glaze's theming contract in FF's words (docs/site.md, Skeleton): \"Set up Glaze in a Solid app with a … theme, … accents, … grays, … corners at … size and … scaling.\" FF's Heading font, Icons, Hover and Primitive have no Glaze setting and its opening names React, so the words, their wrap and the sentence's height differ, and everything under it moves with it."
const ICONS =
	"Glaze's glyphs are FF's icon slots drawn from Lucide (AGENTS.md, Icons: `sigil preset ff set lucide`), not FF's own icon set, so an icon's strokes differ inside an identical box."
const UI_SDK_HIGHLIGHT =
	"UI SDK's Select moves focus into the list when it opens and highlights the focused row (the selected one, else the first); Glaze lights a highlighted row as UI SDK documents it (AGENTS.md: UI SDK's model, not the old build's). FF's Radix select also focuses the row, but its fluid hover only draws on pointer movement, so FF's row stays at rest until hovered."
const COPY_CODE =
	"Glaze's Code tab carries a Copy code button at the right of the bar (docs/site.md, Examples: an example is pasted as is); FF's frame has none, so the bar's right end differs."
const INTER_BUILD =
	'FF self-hosts Inter 4.0 (InterVariable.ttf); the site loads Inter 4.1 from inter-ui (site/src/styles/fonts.css). Glyph advances differ by hundredths of a pixel (Favorites is 80.58px on FF, 80.53px on Glaze), so the idle labels rasterize on other sub-pixel offsets in identical boxes.'
const SENTENCE_SUBPIXEL =
	"The word carries the same value, key cap and style on both sites, but the words before it are Glaze's own (see SETTINGS_SENTENCE), so it starts at a fractional x and its glyphs anti-alias on other sub-pixel offsets in an identical box."
const PILL_NAME =
	"The pill names the page you are on by Glaze's own name for it: Glaze's home is Home where FF's is its Showcase (docs/site.md, Skeleton: the Showcase slot of the rail is Glaze's Sink), so the pill's width follows the shorter word."
const INTRO_HEADER =
	"FF's Introduction hand-rolls its header (app/docs/page.tsx: title and description in one shrink-wrapped block, the arrows at the top, items-start); every other FF page (DocPage, home) centers the arrows on the title row. Glaze uses that one header everywhere, so on the Introduction the arrows sit 4px higher and the title and description keep their own widths."
const PAGE_TEXT =
	"The page's text is Glaze's own (docs/site.md: content comes from Glaze's sources; descriptions are the catalog's lines), so a description wraps to a different number of lines and the page runs to another length."
const BENTO =
	"The bento's tiles are Glaze's examples (docs/site.md, Skeleton: home is the bento from the examples), so its height and the order of its cards differ from FF's."
const HOME_LEDE =
	"The home lede is Glaze's (Refined Solid components on Fluid Functionalism's design and UI SDK.): on a phone it wraps to two lines where FF's one-line lede does not, so the buttons sit 20px lower."

const AUTOCOMPLETE_REST =
	"FF's Autocomplete frames rest open, the list and the inline completion on show until the pointer or focus enters (a hook of FF's docs page, useAtRest); Glaze's examples are app code and rest closed (docs/site-demo-departures.md), so the stage paints the bare field and its first text is the field's own."
const BENTO_PHONE =
	"On a phone a Glaze tile is as tall as its preview (docs/site.md: the bento from the examples), where FF's keeps a fixed row, so a tile's height and its place down the page differ."

const PROBLEM_CANVAS =
	"FF draws the Surfaces problem as a fixed 600×640 canvas that scrolls sideways on a phone (`w-[600px] h-[640px]` in `overflow-x-auto`), its three colors labelled beside the dialog with hand-placed arrows (ProblemAnnotations); Glaze lays the picture out to the stage's width and lists the same three colors as a legend under the dialog, so the stage paints differently and, at 390px where the legend wraps, grows by those lines instead of scrolling."
const PAGE_NAMES =
	"The page carries Glaze's own name (its `meta.ts` title, Glaze's component): Menu where FF's is Dropdown, Number Input (UI SDK's NumberInput) where FF's is NumberField, and Glaze writes Input Message and Thinking Steps as words where FF writes the identifier (InputMessage, ThinkingSteps), so the row's text and the title's width differ."
const PATTERNS_ROW =
	"The rail's top group has Patterns and Storybook rows under Sink (the owner's calls, 2026-12-09: patterns and Storybook are found from the top of the rail, docs/site.md Skeleton), so FF's three top rows are five and every group below starts two rows lower."
const PATTERN_PAGE =
	"AskUserQuestions, InputCopy and Sidebar are Glaze patterns, copied rather than installed (docs/architecture.md#library-and-patterns): a pattern page has no Installation row, the Source section at its end is the install (doc-page.tsx), and the page opens on an intro saying why it is a pattern. FF's page is a registry component with a Copy prompt row."
const COMMAND_FIELD_BOX =
	"FF's input box is its 24px line box centred in the 48px field row, so a press near the row's top or bottom edge misses it; Glaze keeps the 24px line box and stretches the input's box to the row (cross-model review of the FF-value commits, finding 1: the whole bar focuses the field). The text sits where FF's does."

/** One entry per demo page and section: `sections` maps a page's slug to its section numbers. */
function demoStage(
	check: string,
	reason: string,
	sections: Record<string, number[]>,
): Deviation[] {
	return Object.entries(sections).flatMap(([slug, slots]) =>
		slots.map((slot): Deviation => ({
			pair: `example.s${slot}.stage`,
			check,
			scenarios: [`demo:${slug}`],
			reason,
		})),
	)
}

export const deviations: Deviation[] = [
	{
		pair: 'example.code',
		check: 'geometry.height',
		reason:
			"The code under an example is Glaze's own Solid source (docs/site.md: code samples are Glaze's), so its line count differs from FF's React snippet.",
	},
	{
		pair: 'page.title',
		check: 'geometry.width',
		scenarios: ['home'],
		reason:
			"The site's identity is Glaze's (docs/site.md: FF's name is never the site's): the home title reads Glaze, not Fluid Functionalism.",
	},
	// The doc-page template.
	{
		pair: 'example.tabbar',
		check: 'pixels',
		scenarios: ['switch:code'],
		reason: COPY_CODE,
	},
	{
		pair: 'example.stage',
		check: 'pixels',
		scenarios: ['tabs'],
		reason: INTER_BUILD,
	},
	{
		pair: 'example.stage',
		check: 'style.gap',
		reason: STAGE_GAP,
	},
	{ pair: 'prose.section-heading', check: 'geometry.y', reason: SECTION_FLOW },
	{ pair: 'example', check: 'geometry.y', reason: SECTION_FLOW },
	{ pair: 'api.table', check: 'geometry.y', reason: SECTION_FLOW },
	{ pair: 'api.table', check: 'geometry.height', reason: API_CONTENT },
	{ pair: 'api.table', check: 'geometry.width', reason: API_CONTENT },
	{ pair: 'api.head', check: 'geometry', reason: API_CONTENT },
	{ pair: 'api.head', check: 'pixels', reason: API_CONTENT },
	{ pair: 'api.cell', check: 'geometry', reason: API_CONTENT },
	{ pair: 'api.cell', check: 'pixels', reason: API_CONTENT },
	{
		pair: 'example',
		check: 'geometry.height',
		scenarios: ['switch:code'],
		reason:
			"The Code tab shows Glaze's own Solid source (docs/site.md: code samples are Glaze's), longer than FF's React snippet, so the frame is taller.",
	},
	{
		pair: 'example.code',
		check: 'style.color',
		scenarios: ['switch:code'],
		reason:
			"Code is Glaze's own (docs/site.md: code samples are Glaze's) and highlighted by Glaze's highlighter, so its first token and its color differ from FF's Shiki output.",
	},
	// The demo pages (site/oracle/pairs.ts demoPage): each section's frame and stage are the
	// template's frame and stage, so the template's decisions above hold for them.
	...Array.from(
		{ length: DEMO_SECTIONS },
		(_, i) => `example.s${i + 1}`,
	).flatMap((pair): Deviation[] => [
		{ pair, check: 'geometry.y', reason: SECTION_FLOW },
		{ pair: `${pair}.stage`, check: 'style.gap', reason: STAGE_GAP },
	]),
	// What a demo's stage paints, declared per page and section where it differs: a page
	// whose stage matches FF's keeps the check.
	...demoStage('pixels', DEMO_PIXELS, {
		accordion: [1],
		badge: [2, 3],
		banner: [4, 5],
		breadcrumb: [3, 4, 10, 11],
		button: [2, 3, 4],
		calendar: [2, 5],
		card: [1, 2, 3, 4, 5, 6, 7],
		'chat-message': [1, 3],
		checkbox: [1, 2, 3],
		'color-picker': [2, 6],
		combobox: [1, 2, 3, 4, 5, 6, 7, 8, 9],
		command: [2],
	}),
	// The per-page Installation row (FF's DocPage install block, doc-page.tsx).
	{ pair: 'page.copy-prompt', check: 'pixels', reason: ICONS },
	{
		pair: 'page.copy-prompt',
		check: 'geometry.y',
		reason:
			"Glaze's page header carries a sources line under the description (Design: Fluid Functionalism ↗, Behavior: UI SDK ↗; docs/site.md: every page derived from FF says so and links its FF page), and a page's intro is a block of its own, so the Installation row starts lower than FF's.",
	},
	// Motion: FF's page text hand-rolls an inline code chip.
	{
		pair: 'prose.inline-code',
		check: 'style.padding',
		scenarios: ['motion'],
		reason:
			"FF's Motion page hand-rolls its first chip (app/docs/motion/page.tsx: `mx-1 px-1 py-0.5 text-site-caption`, sans) instead of its global chip (globals.css `code:not(pre code)`: 1px 4px, mono); Glaze's prose has one chip, FF's global one.",
	},
	{
		pair: 'prose.inline-code',
		check: 'geometry',
		scenarios: ['motion'],
		reason:
			"Different words in different text: FF's first Motion chip is a hand-rolled sans token in its own sentence; Glaze's is its global mono chip in Glaze's text (see style.padding on motion).",
	},
	{
		pair: 'prose.paragraph',
		check: 'geometry',
		scenarios: ['motion'],
		reason:
			"The Motion page's first paragraph with code is a different sentence on each site (Glaze's page text describes Glaze's motion module), so its offset and wrap differ.",
	},
	// The chrome.
	{ pair: 'rail.top-item', check: 'text', reason: SINK_ROW },
	{
		pair: 'rail.top-item',
		check: 'style',
		scenarios: ['home'],
		reason: `${SINK_ROW} On FF's home that row is the active one; Glaze's home (the bento) has no row, so Sink stays idle.`,
	},
	{
		pair: 'rail.item-active',
		check: 'geometry.y',
		reason: RAIL_GROUPS,
	},
	{
		pair: 'rail.item-active',
		check: 'missing',
		scenarios: ['home'],
		reason: `${SINK_ROW} Glaze's home has no rail row to be active.`,
	},
	{
		pair: 'rail.item-active',
		check: 'text',
		scenarios: ['changelog'],
		reason:
			'FF marks Changelog with a "New" dot from its release marks; Glaze\'s site keeps no release marks, so the row reads only Changelog.',
	},
	{
		pair: 'rail.item-idle',
		check: 'geometry.y',
		reason: RAIL_GROUPS,
	},
	{ pair: 'rail.group-heading', check: 'geometry.y', reason: PATTERNS_ROW },
	{ pair: 'rail.search', check: 'pixels', reason: ICONS },
	{ pair: 'panel', check: 'geometry.height', reason: SETTINGS_SENTENCE },
	{
		pair: 'panel.sentence',
		check: 'geometry.height',
		reason: SETTINGS_SENTENCE,
	},
	{ pair: 'panel.word', check: 'geometry.x', reason: SETTINGS_SENTENCE },
	{ pair: 'panel.word', check: 'pixels', reason: SENTENCE_SUBPIXEL },
	{ pair: 'panel.word-key', check: 'pixels', reason: SENTENCE_SUBPIXEL },
	{
		pair: 'popup',
		check: 'geometry',
		scenarios: ['panel:select'],
		reason: `The list opens under the Radius word, which sits elsewhere in the sentence: ${SETTINGS_SENTENCE}`,
	},
	// The floating bar (mobile-nav.tsx) and its menus.
	{ pair: 'mobile.page-pill', check: 'pixels', reason: ICONS },
	{
		pair: 'mobile.page-pill',
		check: 'geometry.width',
		scenarios: ['home'],
		reason: PILL_NAME,
	},
	{
		pair: 'mobile.page-pill',
		check: 'geometry.width',
		scenarios: ['menu', 'input-message', 'thinking-steps'],
		reason: `The pill names the page you are on: ${PAGE_NAMES}`,
	},
	{ pair: 'mobile.settings-button', check: 'pixels', reason: ICONS },
	{
		pair: 'mobile.pages-item-active',
		check: 'geometry.y',
		scenarios: ['mobile:pages'],
		reason: `The menu opens scrolled to center the page you are on (FF's scrollIntoView, block center). Switch sits near the end of FF's list, which runs out first and holds the row lower (at compact size, measured: FF's list at its end, scrollTop 1145 of 1145; Glaze's centers it); ${RAIL_GROUPS}`,
	},
	{ pair: 'mobile.settings', check: 'geometry.y', reason: SETTINGS_SENTENCE },
	{
		pair: 'mobile.settings',
		check: 'geometry.height',
		reason: SETTINGS_SENTENCE,
	},
	{
		pair: 'mobile.settings-sentence',
		check: 'geometry.height',
		reason: SETTINGS_SENTENCE,
	},
	{
		pair: 'mobile.settings-word',
		check: 'geometry.x',
		reason: SETTINGS_SENTENCE,
	},
	{
		pair: 'mobile.settings-word',
		check: 'geometry.y',
		reason: SETTINGS_SENTENCE,
	},
	{ pair: 'mobile.settings-word', check: 'pixels', reason: SENTENCE_SUBPIXEL },
	{
		pair: 'mobile.settings-copy',
		check: 'geometry.y',
		reason: SETTINGS_SENTENCE,
	},
	{ pair: 'mobile.settings-copy', check: 'pixels', reason: ICONS },
	{ pair: 'panel.copy-prompt', check: 'geometry.y', reason: SETTINGS_SENTENCE },
	{ pair: 'panel.copy-prompt', check: 'pixels', reason: ICONS },
	{ pair: 'page.prev', check: 'pixels', reason: ICONS },
	{ pair: 'page.next', check: 'pixels', reason: ICONS },
	{
		pair: 'page.prev',
		check: 'geometry.y',
		scenarios: ['docs'],
		reason: INTRO_HEADER,
	},
	{
		pair: 'page.next',
		check: 'geometry.y',
		scenarios: ['docs'],
		reason: INTRO_HEADER,
	},
	{
		pair: 'page.title',
		check: 'geometry.width',
		scenarios: ['docs'],
		reason: INTRO_HEADER,
	},
	{
		pair: 'page.title',
		check: 'pixels',
		scenarios: ['docs'],
		reason: `${INTRO_HEADER} The crops differ in width with it.`,
	},
	{
		pair: 'page.description',
		check: 'geometry.width',
		scenarios: ['docs'],
		reason: INTRO_HEADER,
	},
	{ pair: 'page.description', check: 'geometry.height', reason: PAGE_TEXT },
	{ pair: 'page', check: 'geometry.height', reason: PAGE_TEXT },
	{
		pair: 'home.docs-link',
		check: 'geometry.y',
		scenarios: ['home'],
		viewports: [390],
		reason: HOME_LEDE,
	},
	{ pair: 'home.card', check: 'geometry.height', reason: BENTO },
	...['toolbar', 'number-field', 'kbd', 'autocomplete'].flatMap((slug) =>
		(['geometry.height', 'geometry.y'] as const).map((check) => ({
			pair: `home.tile-${slug}`,
			check,
			scenarios: ['home'],
			viewports: [390],
			reason: BENTO_PHONE,
		})),
	),
	// Frames 1 to 3 open on other text (the field's own against FF's open list), so their
	// pixels are not compared; style and geometry hold them.
	...[4, 5].map((n) => ({
		pair: `example.s${n}.stage`,
		check: 'pixels',
		scenarios: ['demo:autocomplete'],
		reason: AUTOCOMPLETE_REST,
	})),
	...[1, 2, 3].flatMap((n) =>
		(['style.color', 'style.font-size'] as const).map((check) => ({
			pair: `example.s${n}.stage`,
			check,
			scenarios: ['demo:autocomplete'],
			reason: AUTOCOMPLETE_REST,
		})),
	),
	// FF 80c6f1f's four pages once the library took FF's Kbd, Toolbar, NumberField and
	// Autocomplete (ff/head-components): what still differs is the library as shipped or a
	// composition the demo cannot copy (docs/site-demo-departures.md).
	{
		pair: 'example.s4.stage',
		check: 'pixels',
		scenarios: ['demo:kbd'],
		reason: `${COMPONENT} On a dark surface: Button's \`shortcut\` draws the inverted caps with Button's spacing for a trailing shortcut (12px end padding, the label in its own box), where FF composes a KbdGroup into the label at 16px (docs/site-demo-departures.md: Glaze's Button takes no children), so the button is 2px narrower and the caps sit 2px right; the caps match.`,
	},
	{
		pair: 'example.s5.stage',
		check: 'pixels',
		scenarios: ['demo:kbd'],
		reason: `${COMPONENT} Listen for it: Save's caps come from Button's \`shortcut\` (see the On a dark surface frame), and the status line is Glaze's muted text style, 13px on a 20px line, where FF's \`text-[13px]\` inherits a 19.5px line, so "Not saved yet" sits half a pixel lower.`,
	},

	{
		pair: 'example.s3.stage',
		check: 'pixels',
		scenarios: ['demo:command'],
		reason: `${ICONS} Suggestions: the glyphs (search, calendar, settings, moon, link) are Lucide's and the Settings row's text lands on other sub-pixels (0.1 to 0.2% of the stage); rows, hairline, group gaps and caps match.`,
	},
	{
		pair: 'example.s4.stage',
		check: 'pixels',
		scenarios: ['demo:command'],
		viewports: [390],
		reason: `${ICONS} At 390px the Tabs frame's glyphs (search, plus, moon, link) are Lucide's and the active tab's label lands on other sub-pixels (about 0.1% of the stage).`,
	},

	{
		pair: 'home.card-label',
		check: 'geometry.y',
		scenarios: ['home'],
		viewports: [390],
		reason: `${BENTO} On a phone a tile is as tall as its preview, so the first tile's label sits where Glaze's InputMessage example ends.`,
	},
	{ pair: 'command.input', check: 'geometry.y', reason: COMMAND_FIELD_BOX },
	{
		pair: 'command.input',
		check: 'geometry.height',
		reason: COMMAND_FIELD_BOX,
	},
	{
		pair: 'command.input',
		check: 'pixels',
		reason: `${INTER_BUILD} Along the placeholder the offsets add up to its last word.`,
	},
	{
		pair: 'popup',
		check: 'geometry.height',
		scenarios: ['panel:select'],
		reason:
			"Glaze's Shape has six values (none to pill), FF's Radius three, so the Radius menu is taller.",
	},
	{
		pair: 'popup.item-selected',
		check: 'geometry.y',
		scenarios: ['panel:select'],
		reason:
			"Glaze's Shape lists none and sharp before rounded, FF's Radius sharp only, so the selected Rounded row sits lower.",
	},
	{
		pair: 'popup.item-selected',
		check: 'style.background',
		scenarios: ['panel:select'],
		reason: UI_SDK_HIGHLIGHT,
	},
	{
		pair: 'popup.item-selected',
		check: 'pixels',
		scenarios: ['panel:select'],
		reason: `${ICONS} ${UI_SDK_HIGHLIGHT}`,
	},
	{
		pair: 'popup',
		check: 'geometry.y',
		scenarios: ['select:open'],
		reason: `${SECTION_FLOW} The Select page's first example sits lower, so its popup opens lower.`,
	},
	{
		pair: 'popup',
		check: 'pixels',
		scenarios: ['select:open'],
		reason: UI_SDK_HIGHLIGHT,
	},
	{
		pair: 'popup.item',
		check: 'style.color',
		scenarios: ['select:open'],
		reason: UI_SDK_HIGHLIGHT,
	},
	{
		pair: 'popup.item',
		check: 'style.color',
		scenarios: ['panel:select'],
		reason: `The pair is each list's first row, and the lists differ: FF's corners are Sharp, Rounded, Pill (settings-sentence.tsx), Glaze's the radius levels from None to Sharp. Under --shape sharp FF's first row is the chosen one and draws in the foreground; Glaze's None is not. ${SETTINGS_SENTENCE}`,
	},
	{
		pair: 'popup.item',
		check: 'pixels',
		scenarios: ['select:open'],
		reason: UI_SDK_HIGHLIGHT,
	},
	{
		pair: 'changelog.release-title',
		check: 'geometry.y',
		scenarios: ['changelog'],
		reason:
			"Glaze's changelog intro is its own (how a release is cut and published, three lines) where FF's header is one line and a Copy upgrade prompt button, so the first release starts 40px lower.",
	},
	{
		pair: 'changelog.release-title',
		check: 'geometry.height',
		scenarios: ['changelog'],
		viewports: [390],
		reason:
			"The first release's title is each project's own: FF's latest (live) wraps to two lines at 390px where Glaze's fits on one.",
	},
	...(['geometry.y', 'geometry.height'] as const).map((check): Deviation => ({
		pair: 'changelog.toc',
		check,
		scenarios: ['changelog'],
		reason:
			"FF's changelog is a section per month (a handful of bars); Glaze's is a section per release, so its rail has a bar per release, runs taller than the view and is cut to it 24px from each edge (craft.md: a list longer than the view keeps to it), centered at the same middle of the view.",
	})),
	// Batch B demos (docs/site-demo-departures.md): frames FF builds with options Glaze's frame
	// does not have, and demos FF drives with what Glaze does not port.
	...[
		'example.tabbar:geometry.height',
		'example.tabbar:pixels',
		'example.tab-active:geometry.y',
		'example.inspect:geometry',
		'example.stage:geometry.y',
		'example:geometry.height',
	].map((key) => ({
		pair: key.split(':')[0]!,
		check: key.split(':')[1]!,
		scenarios: ['fluid-hover'],
		reason: GLIDE_PLAYBACK,
	})),
	...[
		'example.tabbar:style.gap',
		'example.tabbar:style.radius',
		'example.tab-active:geometry.width',
		'example.tab-active:text',
		'example.inspect:extra',
		'example.stage:geometry.y',
		'example:geometry.height',
	].map((key) => ({
		pair: key.split(':')[0]!,
		check: key.split(':')[1]!,
		scenarios: ['typography'],
		reason: HEADING_FONT,
	})),
	...['example.tabbar', 'example.tab-active'].map((pair) => ({
		pair,
		check: 'pixels',
		scenarios: ['reveal'],
		reason: `The Landing frame sits on a fractional y on Glaze's page (after the intro's code block on the library's 19.5px line height, as the section heading above it), so the demo's toolbar (Default, Subtle) rasterizes one subpixel row apart from FF's; its boxes, text and styles match. ${ICONS} The toolbar's Replay draws Lucide's rotate-ccw.`,
	})),
	...[
		'example.tabbar:geometry',
		'example.tabbar:style.border',
		'example.tabbar:style.padding',
		'example.tab-active:geometry',
		'example.stage:geometry.height',
		'example.stage:style.font-size',
		'example.stage:style.font-weight',
		'example.stage:style.color',
		'example.stage:style.line-height',
	].map((key) => ({
		pair: key.split(':')[0]!,
		check: key.split(':')[1]!,
		scenarios: ['typography'],
		reason: HEADING_FONT,
	})),
	{
		pair: 'prose.section-heading',
		check: 'pixels',
		scenarios: ['reveal', 'typography'],
		reason:
			"The first section heading sits on a fractional y on Glaze's page (490.23px on Reveal, after the intro's code block on the library's 19.5px line height; on Typography after the Markdown example, whose 13px text is the library's 1.5 line height, see LIBRARY_LINE), so the same glyphs land on different subpixels; geometry is compared on its own.",
	},
	{
		pair: 'example.stage',
		check: 'pixels',
		scenarios: ['reveal'],
		reason: `${ICONS} The landing's sidebar draws Lucide's inbox, user and clock; the toolbar's Subtle tab and the page's links sit a subpixel apart from FF's.`,
	},
	{
		pair: 'example.stage',
		check: 'geometry.height',
		scenarios: ['surfaces'],
		viewports: [390],
		reason: PROBLEM_CANVAS,
	},
	{
		pair: 'example',
		check: 'geometry.height',
		scenarios: ['surfaces'],
		viewports: [390],
		reason: PROBLEM_CANVAS,
	},
	{
		pair: 'example.stage',
		check: 'pixels',
		scenarios: ['surfaces'],
		reason: PROBLEM_CANVAS,
	},
	// The chrome on the batch B pages.
	{
		pair: 'rail.item-active',
		check: 'text',
		scenarios: ['field', 'input', 'reveal', 'typography'],
		reason:
			'FF marks these pages with a "New" dot from its release marks; Glaze\'s site keeps no release marks, so the row reads only the name.',
	},
	{
		pair: 'rail.item-active',
		check: 'text',
		scenarios: ['menu', 'input-message', 'thinking-steps'],
		reason: PAGE_NAMES,
	},
	// Batch A demo pages: what the library draws differently (listed in the batch report).
	{
		pair: 'example.s2',
		check: 'geometry.height',
		scenarios: ['demo:carousel'],
		reason: `${COMPONENT} Autoplay carries CarouselPlayToggle (a 36px button in the dots' row, 18px taller than the dots): UI SDK stops rotation once the user pages, so the toggle is the way to start it again.`,
	},
	{
		pair: 'example.s2.stage',
		check: 'geometry.height',
		scenarios: ['demo:carousel'],
		reason: `${COMPONENT} Autoplay carries CarouselPlayToggle (a 36px button in the dots' row, 18px taller than the dots): UI SDK stops rotation once the user pages, so the toggle is the way to start it again.`,
	},
	{
		pair: 'example.s3',
		check: 'geometry.height',
		scenarios: ['demo:checkbox'],
		reason: `${COMPONENT} An invalid checkbox row is spaced and colored by the library (its label takes the danger color).`,
	},
	{
		pair: 'example.s3.stage',
		check: 'geometry.height',
		scenarios: ['demo:checkbox'],
		reason: `${COMPONENT} An invalid checkbox row is spaced and colored by the library (its label takes the danger color).`,
	},
	{
		pair: 'example.s3.stage',
		check: 'style.color',
		scenarios: ['demo:checkbox'],
		reason: `${COMPONENT} An invalid checkbox row is spaced and colored by the library (its label takes the danger color).`,
	},
	{
		pair: 'example.s1',
		check: 'geometry.height',
		scenarios: ['demo:color-picker'],
		reason: `${COMPONENT} The picker card's rows (rails, format menu, field, swatch strip) are the library's heights.`,
	},
	{
		pair: 'example.s1.stage',
		check: 'geometry.height',
		scenarios: ['demo:color-picker'],
		reason: `${COMPONENT} The picker card's rows (rails, format menu, field, swatch strip) are the library's heights.`,
	},
	{
		pair: 'example.s3',
		check: 'geometry.height',
		scenarios: ['demo:color-picker'],
		reason: `${COMPONENT} The picker card's rows (rails, format menu, field, swatch strip) are the library's heights.`,
	},
	{
		pair: 'example.s3.stage',
		check: 'geometry.height',
		scenarios: ['demo:color-picker'],
		reason: `${COMPONENT} The picker card's rows (rails, format menu, field, swatch strip) are the library's heights.`,
	},
	{
		pair: 'example.s4',
		check: 'geometry.height',
		scenarios: ['demo:color-picker'],
		reason: `${COMPONENT} The picker card's rows (rails, format menu, field, swatch strip) are the library's heights.`,
	},
	{
		pair: 'example.s4.stage',
		check: 'geometry.height',
		scenarios: ['demo:color-picker'],
		reason: `${COMPONENT} The picker card's rows (rails, format menu, field, swatch strip) are the library's heights.`,
	},
	{
		pair: 'example.s5',
		check: 'geometry.height',
		scenarios: ['demo:color-picker'],
		reason: `${COMPONENT} The picker card's rows (rails, format menu, field, swatch strip) are the library's heights.`,
	},
	{
		pair: 'example.s5.stage',
		check: 'geometry.height',
		scenarios: ['demo:color-picker'],
		reason: `${COMPONENT} The picker card's rows (rails, format menu, field, swatch strip) are the library's heights.`,
	},
	// Calendar's several-month and cell-size rows are the library's (calendar.stylex.ts): the
	// caption and weekday rows keep the control height whatever the cell, where FF's
	// react-day-picker sizes its weekday row 0.8 × the cell and its caption row to the cell.
	...(
		[
			['example.s3', 'geometry.height'],
			['example.s3.stage', 'geometry.height'],
			['example.s4', 'geometry.height'],
			['example.s4.stage', 'geometry.height'],
			['example.s6', 'geometry.height'],
			['example.s6.stage', 'geometry.height'],
		] as const
	).map(([pair, check]): Deviation => ({
		pair,
		check,
		scenarios: ['demo:calendar'],
		reason: `${COMPONENT} Glaze's caption and weekday rows are the control height (36px) at every cell size; FF's weekday row is 0.8 × the cell and its caption row the cell, so the months run to another height.`,
	})),
	...(
		[
			'style.font-size',
			'style.font-weight',
			'style.line-height',
			'style.color',
		] as const
	).map((check): Deviation => ({
		pair: 'example.s4.stage',
		check,
		scenarios: ['demo:calendar'],
		reason: `${COMPONENT} The stage's first text: Glaze's stacked months keep UI SDK's CalendarHeading (the live h2 that announces the visible months, visually hidden) before the grids, so the first text is the heading's (13/20 semibold); FF's first text is the weekday row.`,
	})),
	// The playground's two months stack at 390px (FF's Auto), as Stacked months does.
	...(
		[
			['example.s1', 'geometry.height'],
			['example.s1.stage', 'geometry.height'],
		] as const
	).map(([pair, check]): Deviation => ({
		pair,
		check,
		scenarios: ['demo:calendar'],
		viewports: [390],
		reason: `${COMPONENT} Glaze's caption and weekday rows are the control height (36px) at every cell size; FF's weekday row is 0.8 × the cell and its caption row the cell, so the stacked months run to another height.`,
	})),
	...(
		[
			'style.font-size',
			'style.font-weight',
			'style.line-height',
			'style.color',
		] as const
	).map((check): Deviation => ({
		pair: 'example.s1.stage',
		check,
		scenarios: ['demo:calendar'],
		viewports: [390],
		reason: `${COMPONENT} The playground's months stack at 390px: Glaze's stacked months keep UI SDK's CalendarHeading (the live h2 that announces the visible months, visually hidden) before the grids, so the first text is the heading's (13/20 semibold); FF's first text is the weekday row.`,
	})),
	// The playground panel (site/oracle/pairs.ts `playground`).
	{
		pair: 'playground.switch',
		check: 'pixels',
		scenarios: ['demo:card'],
		viewports: [1440],
		reason: `${INTER_BUILD} At 1440px the last glyph of "Description" lands on another sub-pixel.`,
	},
	{
		pair: 'playground',
		check: 'geometry.y',
		scenarios: [
			'demo:breadcrumb',
			'demo:button',
			'demo:calendar',
			'demo:card',
			'demo:patterns/ask-user-questions',
			'demo:patterns/sidebar',
			'demo:toc',
		],
		reason: `From 1280px the panel sits under the settings: ${SETTINGS_SENTENCE} Below that it sits under the preview, where the page above it runs to another length: ${SECTION_FLOW}`,
	},
	{
		pair: 'playground',
		check: 'geometry.height',
		scenarios: ['demo:breadcrumb'],
		reason:
			"FF's panel has an Open menus on hover switch; UI SDK's Menu trigger has no hover opening, so Glaze's panel is one 36px row shorter (docs/site-demo-departures.md).",
	},
	{
		pair: 'playground',
		check: 'geometry.height',
		scenarios: [
			'demo:calendar',
			'demo:card',
			'demo:patterns/ask-user-questions',
			'demo:patterns/sidebar',
		],
		reason:
			"FF's panel ends on a Get code row (a registry preset code for the configuration); Glaze has no registry presets and the Code tab is the code, so the panel is that row shorter (docs/site-demo-departures.md).",
	},
	...(['style.color', 'pixels'] as const).map((check): Deviation => ({
		pair: 'example.s9.stage',
		check,
		scenarios: ['demo:combobox'],
		reason:
			"An error reads in Glaze's danger token (Radix red 11 on Glaze's palette), not Tailwind's red-500 that FF's registry uses.",
	})),
	// The Playground (s1) and FF's four sections after it.
	...[1, 2, 3, 4, 5].map((slot): Deviation => ({
		pair: `example.s${slot}.stage`,
		check: 'style',
		scenarios: ['demo:date-picker'],
		reason:
			"Glaze's Date Picker is UI SDK's typed field (AGENTS.md: UI SDK's documented way is the answer), so its demos open on inputs with no text node, where FF's open on a trigger button labelled Pick a date; the stage's first text, and so its font, differs.",
	})),
	...['example.s2', 'example.s2.stage', 'example.s5', 'example.s5.stage'].map(
		(pair): Deviation => ({
			pair,
			check: 'geometry.height',
			scenarios: ['demo:card'],
			viewports: [390],
			reason:
				'The third card reads Glaze\'s truth, "Swap radius, icons and density at runtime" (Glaze has no primitive to swap), where FF\'s says "Swap radius, icons, and primitive at runtime"; at 390px FF\'s longer line wraps once more.',
		}),
	),
	{
		pair: 'page.title',
		check: 'pixels',
		scenarios: ['demo:button', 'demo:checkbox'],
		viewports: [390],
		reason: `${INTER_BUILD} At 390px the title "Button" and "Checkbox" are about 1% off for it.`,
	},
	{
		pair: 'prose.section-heading',
		check: 'pixels',
		scenarios: ['demo:button'],
		viewports: [390],
		reason: `${INTER_BUILD} At 390px the last glyph of "Variants" lands on another sub-pixel.`,
	},
	{
		pair: 'example.s5.stage',
		check: 'pixels',
		scenarios: ['demo:button'],
		reason: `The Loading demo's spinner turns forever, and a capture cancels an infinite animation (motion is a blind spot, docs/site.md#design-oracle): FF sets the arcs' dash only in its keyframes (app/globals.css, 0% and 100% two dots), so with the animation cancelled it paints a whole ring, where Glaze's resting dash is the keyframes' first frame, the two dots. ${STAGE_GAP}`,
	},
	{
		pair: 'example.s3.stage',
		check: 'pixels',
		scenarios: ['demo:accordion'],
		viewports: [390],
		reason: `${INTER_BUILD} At 390px the open item's semibold "Getting Started" lands on other sub-pixels (about 0.1% of the stage).`,
	},
	{
		pair: 'page.title',
		check: 'geometry.width',
		scenarios: ['menu', 'input-message', 'thinking-steps', 'demo:number-input'],
		reason: PAGE_NAMES,
	},
	{
		pair: 'page.next',
		check: 'extra',
		scenarios: ['tooltip'],
		reason: `${RAIL_GROUPS} FF's Tooltip is the last page of its list; Glaze's has a page after it.`,
	},
	{
		pair: 'page.title',
		check: 'geometry.width',
		scenarios: [
			'demo:carousel',
			'demo:chat-message',
			'demo:command',
			'demo:date-picker',
			'demo:patterns/ask-user-questions',
			'demo:patterns/input-copy',
		],
		reason:
			"A page is titled with Glaze's component name (the catalog's: Carousel, Chat Message, Command, Date Picker, Ask User Questions, Input Copy); FF titles its pages by the React export (CarouselDots, ChatMessage, CommandMenu, DatePicker, AskUserQuestions, InputCopy).",
	},
	// Ask User Questions and Input Copy, pattern pages paired with FF's component pages.
	{
		pair: 'page.copy-prompt',
		check: 'missing',
		scenarios: [
			'demo:patterns/ask-user-questions',
			'demo:patterns/input-copy',
			'demo:patterns/sidebar',
		],
		reason: PATTERN_PAGE,
	},
	{
		pair: 'page.description',
		check: 'pixels',
		scenarios: [
			'demo:patterns/ask-user-questions',
			'demo:patterns/input-copy',
			'demo:number-input',
		],
		reason: `${INTER_BUILD} The description is FF's own sentence, so the lines are compared glyph for glyph and the advances add up along the first line (about 1.3% of the crop for Ask User Questions, 2.2% for Input Copy's one line).`,
	},
	{
		pair: 'example.s6',
		check: 'style.border',
		scenarios: ['demo:patterns/ask-user-questions'],
		reason:
			"A free-text question takes focus only when the reader steps to it, never on first mount (cross-model review: on load FF's last free-text demo, about 3,900px down the page, pulls focus, so the first Tab lands there while the reader is at the top). FF's Free text validation demo holds focus after load and its frame draws the focus-within border; Glaze's does not.",
	},
	{
		pair: 'example.s6.stage',
		check: 'pixels',
		scenarios: ['demo:patterns/ask-user-questions'],
		viewports: [390],
		reason:
			"FF's focused Free text validation field draws its caret (see example.s6 style.border); Glaze's is not focused on load. About 0.3% of the stage at 390px dark.",
	},
	{
		pair: 'example.s3.stage',
		check: 'pixels',
		scenarios: ['demo:patterns/ask-user-questions'],
		viewports: [1440, 1100],
		reason:
			"The Continue button's modifier cap: FF's server render draws ⌃ (no navigator on the server) and hydration keeps it (ShortcutChip's suppressHydrationWarning; registry/default/ask-user-questions.tsx, the isMac initializer), so on a Mac FF shows ⌃ on some loads and ⌘ on others; Glaze formats the key with UI SDK's useShortcutHint, ⌘ on Apple platforms from the first render. The narrower cap moves the button and Skip by about 3px, 0.13% of the stage.",
	},
	// Sidebar, a pattern page paired with FF's /docs/sidebar.
	...demoStage(
		'pixels',
		`${DEMO_PIXELS} In the Sidebar's shells that is the glyphs (search, the nav icons, sliders, settings, the theme moon, the chevrons) and the user's avatar: FF draws Micka Touillaud from a portrait in its own assets, Glaze from a generic SVG avatar, and the Functional and perfectly aligned guides, measured from each icon's centre, follow the avatar's box by a pixel. Rows, labels, badges and spacing match.`,
		{ 'patterns/sidebar': [1, 2, 3, 5, 6, 9, 10] },
	),
	...[4, 7].map((slot): Deviation => ({
		pair: `example.s${slot}.stage`,
		check: 'pixels',
		scenarios: ['demo:patterns/sidebar'],
		reason: `${DEMO_PIXELS} Both demos pin a tooltip open while on screen (Actions & badges the row's Branch thread, Resize the rail's Drag to resize / Click to collapse); FF's is captured part-way through its enter animation (faded, still scaling), Glaze's has finished, so the tooltip's box and ink differ. The glyphs and the avatar differ as in the other shells.`,
	})),
	{
		pair: 'example.s8.stage',
		check: 'pixels',
		scenarios: ['demo:patterns/sidebar'],
		viewports: [390],
		reason: `${INTER_BUILD} At 390px the Open settings label lands on other sub-pixels (about 0.1% of the stage).`,
	},
]
