import type { JSX } from '@solidjs/web'

/**
 * An example's source and the URL of its build-time highlighted HTML
 * (`./x.tsx?code`, site/vite/example-code.ts), fetched when it is shown.
 */
export type Code = { source: string; href: string }

/** Code written live, as a playground writes it from its controls: its HTML in place. */
type WrittenCode = { source: string; html: string }

/**
 * One file of a pattern's copy-in source: its path under the app's
 * `patterns/` folder (`blocks/dock/index.tsx`, `shared/press.ts`), its length,
 * and its code, highlighted at build time and loaded when it is shown.
 */
export type PatternFile = {
	path: string
	lines: number
	load: () => Promise<{ default: Code }>
}

/**
 * What an app copies to use a pattern (`~/patterns/<kind>/<name>?pattern`):
 * the pattern's files and every file they reach through relative imports,
 * the `@celados/glaze/*` modules they import, and the packages to add beyond
 * Solid and StyleX.
 */
export type PatternSource = {
	files: PatternFile[]
	modules: string[]
	packages: string[]
}

/** A live example: the component a page renders, its code a tab away. */
export type Example = {
	/** `paused` comes from the frame's play / pause button (`playback`). */
	Component: (props: { paused?: boolean }) => JSX.Element
	code: Code | WrittenCode
	/** One line centered under the frame: what to try in the demo (FF's preview captions). */
	caption?: string
	/**
	 * FF's Replay button in the frame's header (`onReplay`): the demo mounts
	 * afresh, replaying whatever it does on mount and dropping its state.
	 * `true` labels it "Replay animation"; a string is the label.
	 */
	replay?: true | string
	/**
	 * FF's Expand button (`preview-expand`): the frame lifts into a layer over
	 * the whole window with the demo still mounted; Esc or the button brings it
	 * back.
	 */
	expandable?: boolean
	/**
	 * FF's `playbackButton`: a play / pause button in the frame's header for a
	 * demo that runs on its own (scripted cursors), handed to the demo as
	 * `paused`; the demo pauses in place.
	 */
	playback?: boolean
	/** FF's stage options (ComponentPreview `padding`, `minHeightClass`, `align`). */
	stage?: Stage
	/**
	 * FF's `hideHeader`: the frame shows only the live demo, with no Preview /
	 * Code tabs and no Inspect. For a demo that brings its own toolbar to the
	 * frame's top (Reveal) or a specimen whose code is the page's text
	 * (Typography).
	 */
	hideHeader?: boolean
	/**
	 * FF's DarkPreview: the whole frame, bar included, renders in this theme
	 * whatever the page's, with the visitor's accent, gray, radius and size.
	 * Popups the demo opens render in place, so they take it too.
	 */
	theme?: 'dark'
}

/**
 * How the frame's stage holds a demo, as FF's ComponentPreview sets it per
 * example: `padding` (default 48px × 16/32px; `compact` 16px; `responsive`
 * compact on phones; `none`), `minHeight` (default 120) or a fixed `height`,
 * and where the demo sits vertically (`align`, default center).
 */
type Stage = {
	padding?: 'default' | 'compact' | 'responsive' | 'none'
	minHeight?: number
	height?: number
	align?: 'top' | 'center' | 'bottom'
}

/**
 * A playground control: a select over its options, a switch, or a text field
 * (FF's PlaySelect, PLAY_SWITCH and PlayText). `section` opens a group at
 * this control: a title (FF's PlaySection, after a divider), or `true` for a
 * group with no title (FF's PlayDivider alone).
 */
export type PlaygroundControl = {
	key: string
	label: string
	section?: string | true
	/**
	 * FF's PlayField `disabled`: the row fades and takes no input while another
	 * control makes this one moot (Icon only leaves no label to set).
	 */
	disabled?: (values: PlaygroundValues) => boolean
	/**
	 * What the control shows when another control overrides its value (an
	 * image forces Separated on, Inline forces one column); the stored value
	 * comes back once the override lifts.
	 */
	shows?: (values: PlaygroundValues) => string | boolean
	/**
	 * Follows this site setting until the reader picks a value here (FF's Size
	 * follows the right panel's): leave the key out of `initial`.
	 */
	setting?: 'size'
} & (
	| { options: readonly PlaygroundOption[] }
	| { toggle: true }
	| { text: true }
)

/**
 * One choice of a select control: a `label`, or `keys`, a shortcut in UI SDK's
 * syntax (`mod+k`) drawn for the reader's platform (⌘K on Apple platforms,
 * Ctrl+K elsewhere) the way KeyCaps draws it.
 */
type PlaygroundOption = { value: string } & (
	| { label: string }
	| { keys: string }
)

export type PlaygroundValues = Record<string, string | boolean>

/**
 * FF's playground: one demo driven by controls, which sit in the right panel
 * from 1280px while the playground is on screen and under its frame below
 * that. The Code tab shows `code` written from the same values.
 */
export type Playground = {
	/**
	 * The demo. `report` hands back what it measured or holds (how many steps
	 * a trail hid to fit, an expanded state), which `code` reads beside the
	 * controls' values, so the code shows the state on screen.
	 */
	Component: (props: {
		values: PlaygroundValues
		report: (values: PlaygroundValues) => void
	}) => JSX.Element
	controls: readonly PlaygroundControl[]
	initial: PlaygroundValues
	code: (values: PlaygroundValues) => string
	/**
	 * FF's randomize, where it weighs the picks (a rare Loading, no
	 * Destructive); omitted, X picks every option and switch evenly.
	 */
	shuffle?: () => PlaygroundValues
	/**
	 * FF's search row over the controls ("/" focuses it). FF counts its
	 * panel's top-level blocks, not its controls, toward the 8 that bring it,
	 * so of the ported playgrounds only Date Picker's flat list shows it.
	 */
	search?: true
	/**
	 * As an example's: Replay mounts the demo afresh. A function shows it only
	 * for the values where there is something to replay.
	 */
	replay?: true | string | ((values: PlaygroundValues) => true | undefined)
	stage?: Stage
}

type DocSection = {
	title: string
	/** Markdown above the example. */
	text?: string
	example?: Example
	/** FF's Playground section: a demo with controls, in place of an example. */
	playground?: Playground
}

/** One prop of an API table: Glaze's own, or one whose meaning Glaze changes. */
type ApiProp = {
	name: string
	type: string
	default?: string
	description: string
}

/** The API table of one part (`Select`, `SelectTrigger`, a style function). */
export type ApiPart = {
	name: string
	/** Markdown under the part's name. */
	description?: string
	props: ApiProp[]
	/**
	 * The UI SDK component page (`select`) whose part of the same name this part
	 * takes the rest of its props from, verbatim: the table links it instead of
	 * restating them. Omit for a part that is Glaze's alone.
	 */
	sdk?: string
}

/**
 * The body of a doc page (`content/<slug>/page.ts`, default export). The HTML
 * route and the Markdown twin both render it.
 */
export type DocPageData = {
	/** Markdown under the description. */
	intro?: string
	sections: DocSection[]
	/**
	 * Markdown bullets: how it looks, moves and feels, with the values. From
	 * FF's craft notes as Glaze builds them (never FF's React mechanics).
	 */
	design?: string
	/** A pattern's copy-in source, shown after the sections. */
	source?: PatternSource
	api?: ApiPart[]
}

/** A page's place in the site (`content/<slug>/meta.ts`, default export). */
export type PageMeta = {
	title: string
	/**
	 * The page's line under its title. Defaults to `module`'s purpose in
	 * scripts/discovery-groups.json (the Glaze skill's catalog line).
	 */
	description?: string
	/** The public module the page documents (`switch`, `stylex/button`). */
	module?: string
	/**
	 * Its rail group: a discovery group id (`forms`, `feedback`…) or `start` /
	 * `foundations`. Defaults to `module`'s discovery group.
	 */
	group?: string
	/** Sort key inside the group; then title. */
	order?: number
	/** The FF docs page it derives from (`switch` → fluidfunctionalism.com/docs/switch). */
	ff?: string
	/** The UI SDK component it renders (`switch` → ui-sdk.dev/docs/solid/components/switch). */
	sdk?: string
	/**
	 * The upstream a pattern derives from, other than FF (`ff` credits that):
	 * its name and the pinned source it was ported from.
	 */
	upstream?: { name: string; href: string }
}
