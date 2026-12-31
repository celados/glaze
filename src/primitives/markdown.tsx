import type {
	AnimateOptions,
	HtmlIsland,
	HtmlOptions,
	IslandData,
} from '@pierre/words/html'
import type { JSX } from '@solidjs/web'

import { Portal } from '@solidjs/web'
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	For,
	omit,
	onCleanup,
	onSettled,
	Show,
	untrack,
} from 'solid-js'

import type { MarkdownOptions } from './markdown-html'

// `@celados/glaze/primitives/markdown`: streaming Markdown in the browser,
// Glaze's own primitive on `@pierre/words` (a Wasm parser and a DOM patcher
// with no framework in it). Solid owns one container; words owns its content:
//
//   <div data-markdown="root">     the host: the app's attributes land here
//     <p data-markdown="p">…</p>   words' HTML, patched in place per update
//   </div>
//
// - Client only. The server sends the empty container; the browser loads words
//   (and compiles its Wasm) on first mount, then renders. Finished text is a
//   stream that arrived at once. Server-side Markdown (an article, docs) is
//   `renderMarkdown` from `primitives/markdown-html`: an HTML string, no Solid.
// - `createDomRenderer` patches the container: completed blocks are never
//   touched again, a growing paragraph appends to its text node, an open code
//   fence updates only its changed lines.
// - Islands (` ```island-NAME {"id": …} ``` ` fences, or inline
//   `:name[label]{…}` when `inline`) mount Solid components into the hosts
//   words leaves for them; the same `id` keeps the same component.
// - Wide blocks (a fence's `<pre>`, a table, a Mermaid diagram) can scroll in
//   a frame the app renders (`scrollFrame`, a ScrollArea): the block moves
//   into the frame's content. words owns its HTML and patches it by
//   position, dropping attributes and children it did not write, so the
//   frames come off before every update (each block back in its place) and go
//   back on after it, around the same block nodes; a block words replaced
//   gets a new frame. words never sees a frame.
// - If words cannot load (a CSP without `'wasm-unsafe-eval'`), the container
//   shows the source text and carries `data-markdown-failed`.
//
// Unstyled: the look is `@celados/glaze/markdown` with `markdown.css`.

export type { MarkdownOptions } from './markdown-html'

type Words = typeof import('@pierre/words/html')
let words: Promise<Words> | undefined
/** words' module, fetched and compiled once per page, on the first mount. */
const loadWords = () => (words ??= import('@pierre/words/html'))

/**
 * Enable the code buttons in a static `renderMarkdown` root without loading
 * the parser in the browser. Return the cleanup from `onSettled`. The live
 * `Markdown` component already handles its buttons through words.
 */
export function attachMarkdownActions(root: HTMLElement): () => void {
	const feedback = new Map<HTMLButtonElement, ReturnType<typeof setTimeout>>()
	let disposed = false

	function reset(button: HTMLButtonElement) {
		clearTimeout(feedback.get(button))
		feedback.delete(button)
		button.textContent = 'Copy'
	}

	function handleClick(event: MouseEvent) {
		if (!(event.target instanceof Element)) return
		const button = event.target.closest('button[data-code-action]')
		if (!(button instanceof HTMLButtonElement) || button.disabled) return
		if (button.closest('[data-markdown="root"]') !== root) return
		const block = button.closest('[data-markdown="code-block"]')
		const code = block?.querySelector('pre code')?.textContent
		if (!block || code == null) return

		if (button.dataset.codeAction === 'copy') {
			void navigator.clipboard?.writeText(code).then(
				() => {
					if (disposed || !root.contains(button)) return
					clearTimeout(feedback.get(button))
					button.textContent = 'Copied'
					feedback.set(
						button,
						setTimeout(() => reset(button), 2000),
					)
				},
				() => {
					// Permission denied. Leave Copy available for another attempt.
				},
			)
		} else if (button.dataset.codeAction === 'download') {
			const language = block.getAttribute('data-language') ?? ''
			const link = root.ownerDocument.createElement('a')
			link.download = `code.${/^[a-z0-9]+$/i.test(language) ? language : 'txt'}`
			const url = URL.createObjectURL(
				new Blob([code], { type: 'text/plain;charset=utf-8' }),
			)
			link.href = url
			link.click()
			// Let the browser claim the download even if the root unmounts.
			setTimeout(() => URL.revokeObjectURL(url), 1000)
		}
	}

	root.addEventListener('click', handleClick)
	return () => {
		disposed = true
		root.removeEventListener('click', handleClick)
		for (const button of feedback.keys()) reset(button)
	}
}

/** A component words mounts from an `island-NAME` fence (or inline directive). */
export type MarkdownIsland = Pick<
	HtmlIsland,
	'inline' | 'pending' | 'fallback'
> & {
	/**
	 * Return false to show the fence's source instead. Default: accept. Read
	 * again when its signals change: a mounted island it now rejects shows its
	 * `fallback` text.
	 */
	accepts?: (data: IslandData) => boolean
	/**
	 * The island's content, created once per `id`: `data()` is the fence's JSON
	 * and follows edits to it, so the component keeps its state while the
	 * label, the payload or the text around it change. Returning `null` shows
	 * the `fallback` text instead.
	 */
	render: (data: () => IslandData) => JSX.Element
}

export type MarkdownIslands = Readonly<Record<string, MarkdownIsland>>

export type MarkdownProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'children'
> &
	MarkdownOptions & {
		/** The Markdown source: the whole text so far, not the latest chunk. */
		text: string
		/**
		 * The text is still arriving: unfinished syntax is completed for display
		 * (`parseIncomplete`), the caret shows and new text can fade in.
		 */
		streaming?: boolean
		/** Repair unfinished syntax while streaming. Default: `true`. */
		parseIncomplete?: boolean
		/** Fade in text as it arrives (only while streaming). Default: `false`. */
		animated?: boolean | AnimateOptions
		/** A caret after the last character while streaming. */
		caret?: 'block' | 'circle'
		/** Components available to `island-NAME` fences, keyed by NAME. */
		islands?: MarkdownIslands
		/**
		 * Renders the scrolling frame each wide block (a fence's `<pre>`, a
		 * table, a Mermaid diagram) moves into, such as a ScrollArea: call
		 * `content` with the element the block goes in. Without it the blocks
		 * are words' own and scroll as `markdown.css` says.
		 */
		scrollFrame?: (props: MarkdownScrollFrameProps) => JSX.Element
	}

/** What `scrollFrame` renders a frame for. */
export type MarkdownScrollFrameProps = {
	/**
	 * `code`: a fenced block's `<pre>` (its frame keeps the code's max height,
	 * so it scrolls both ways); `table`; `diagram`: a Mermaid block.
	 */
	block: MarkdownScrollBlock
	/** Call with the frame's content element, where the block is placed. */
	content: (element: HTMLElement) => void
}

export type MarkdownScrollBlock = 'code' | 'table' | 'diagram'

/** The blocks that scroll, by the `data-markdown` words gives them. */
const scrollBlocks: Record<string, MarkdownScrollBlock> = {
	PRE: 'code',
	TABLE: 'table',
	DIV: 'diagram',
}
const scrollSelector =
	'[data-markdown="code-block"] > pre, [data-markdown="table"], [data-markdown="mermaid"]'

/** One wide block in its frame: `slot` takes the block's place in words' tree. */
type Framed = {
	block: HTMLElement
	kind: MarkdownScrollBlock
	slot: HTMLDivElement
	content?: HTMLElement
	/** Saved while the frame is off: its scroll offsets and the focus in it. */
	scroll?: { left: number; top: number }
	focus?: HTMLElement
}

const optionKeys = [
	'components',
	'plugins',
	'cjk',
	'math',
	'allowedHtml',
	'controls',
	'lineNumbers',
	'allowedElements',
	'disallowedElements',
	'unwrapDisallowed',
	'urlTransform',
	'idPrefix',
] as const satisfies readonly (keyof MarkdownOptions)[]

type Mounted = ReturnType<
	ReturnType<Words['createDomRenderer']>['getIslands']
>[number]

/**
 * Streaming Markdown in a `<div data-markdown="root">`, rendered in the
 * browser. Pass the accumulated `text` and `streaming` while it arrives; Solid
 * never diffs the content, words patches it. Native attributes and handlers
 * land on the `<div>`.
 */
export function Markdown(props: MarkdownProps) {
	const rest = omit(
		props,
		'text',
		'streaming',
		'parseIncomplete',
		'animated',
		'caret',
		'islands',
		'scrollFrame',
		...optionKeys,
	)
	const id = createUniqueId()

	const islandOptions = createMemo((): HtmlOptions['islands'] => {
		const islands = props.islands
		if (islands === undefined) return undefined
		return Object.fromEntries(
			Object.entries(islands).map(([name, island]) => [
				name,
				{
					inline: island.inline,
					pending: island.pending,
					fallback: island.fallback,
					// words calls this while it renders, inside the update effect: a
					// one-off check there. Following `accepts` (a signal it reads) is
					// IslandPortal's `accepted` memo, so the read here is untracked.
					accepts: (data: IslandData) =>
						untrack(() => island.accepts?.(data) ?? true),
				},
			]),
		)
	})
	const options = (): HtmlOptions => {
		const next: HtmlOptions = { islands: islandOptions() }
		for (const key of optionKeys) {
			if (props[key] !== undefined)
				(next as Record<string, unknown>)[key] = props[key]
		}
		next.idPrefix ??= `${id}-`
		return next
	}
	const active = () => !!props.streaming
	// Completion guesses what the stream will send, so finished text never uses it.
	const incomplete = () => active() && (props.parseIncomplete ?? true)

	let root!: HTMLDivElement
	let renderer: ReturnType<Words['createDomRenderer']> | undefined
	let painted = false
	const [loaded, setLoaded] = createSignal<Words | 'failed'>()
	onSettled(() => {
		let live = true
		loadWords().then(
			(module) => live && setLoaded(() => module),
			(error: unknown) => {
				if (!live) return
				console.error('Markdown: @pierre/words did not load', error)
				setLoaded('failed')
			},
		)
		return () => {
			live = false
		}
	})
	// Mounted islands by key. words keeps a key's portal target across edits
	// but may hand back a new record for it, so components follow the key.
	const [islands, setIslands] = createSignal<ReadonlyMap<string, Mounted>>(
		new Map(),
	)
	let mountedList: readonly Mounted[] = []
	onCleanup(() => renderer?.disconnect())

	// Wide blocks in their frames. `frames` is the list as placed; the signal
	// renders one frame per entry.
	const [framed, setFramed] = createSignal<readonly Framed[]>([])
	let frames: readonly Framed[] = []
	const place = (frame: Framed) => {
		const { block, slot, content } = frame
		if (content === undefined || !block.isConnected) return
		block.replaceWith(slot)
		content.append(block)
		const viewport = content.parentElement
		if (frame.scroll && viewport) {
			viewport.scrollLeft = frame.scroll.left
			viewport.scrollTop = frame.scroll.top
		}
		if (frame.focus?.isConnected) frame.focus.focus({ preventScroll: true })
		frame.scroll = frame.focus = undefined
	}
	/** Every block back in words' tree, where its frame stood. */
	const unframe = () => {
		for (const frame of frames) {
			if (!frame.slot.isConnected) continue
			const viewport = frame.content?.parentElement
			if (viewport)
				frame.scroll = { left: viewport.scrollLeft, top: viewport.scrollTop }
			const active = document.activeElement
			if (active instanceof HTMLElement && frame.slot.contains(active))
				frame.focus = active
			frame.slot.replaceWith(frame.block)
		}
	}
	/** Frames back on the blocks words kept, new frames for new blocks. */
	const reframe = (enabled: boolean) => {
		const next: Framed[] = []
		if (enabled) {
			const kept = new Map(frames.map((frame) => [frame.block, frame]))
			for (const block of root.querySelectorAll<HTMLElement>(scrollSelector)) {
				// Blocks of a nested Markdown (in an island) are its own.
				if (block.closest('[data-markdown="root"]') !== root) continue
				const frame = kept.get(block) ?? {
					block,
					kind: scrollBlocks[block.tagName] ?? 'diagram',
					slot: document.createElement('div'),
				}
				frame.slot.dataset.markdown = 'scroll'
				frame.slot.dataset.block = frame.kind
				next.push(frame)
				place(frame)
			}
		}
		const changed =
			next.length !== frames.length ||
			next.some((frame, at) => frame !== frames[at])
		frames = next
		if (changed) setFramed(next)
	}

	createEffect(
		() => ({
			words: loaded(),
			text: props.text,
			incomplete: incomplete(),
			active: active(),
			animated: props.animated ?? false,
			caret: props.caret,
			options: options(),
			hasIslands: props.islands !== undefined,
			framed: props.scrollFrame !== undefined,
		}),
		(next) => {
			if (next.words === undefined) return
			if (next.words === 'failed') {
				unframe()
				reframe(false)
				root.textContent = next.text
				return
			}
			if (renderer === undefined) {
				renderer = next.words.createDomRenderer(root, next.options)
				renderer.connect()
			}
			unframe()
			renderer.configure(next.options)
			// The first paint shows what has arrived so far at once: nothing to fade.
			renderer.update(
				next.text,
				next.incomplete,
				next.active,
				painted ? next.animated : false,
				next.caret,
			)
			painted = true
			reframe(next.framed)
			if (next.hasIslands || mountedList.length !== 0) {
				const mounted = renderer.getIslands()
				if (mounted !== mountedList) {
					mountedList = mounted
					setIslands(new Map(mounted.map((island) => [island.key, island])))
				}
			}
		},
	)

	return (
		<>
			<div
				{...rest}
				ref={root}
				data-markdown="root"
				data-streaming={active() || undefined}
				data-markdown-failed={loaded() === 'failed' || undefined}
				aria-busy={active() || loaded() === undefined ? 'true' : undefined}
			/>
			<For each={framed()}>
				{(frame) => (
					<Portal mount={frame.slot}>
						{untrack(() =>
							props.scrollFrame?.({
								block: frame.kind,
								content: (element) => {
									frame.content = element
									// Placed once the frame exists; until then the block stays
									// in words' tree.
									if (frames.includes(frame) && !frame.slot.isConnected)
										place(frame)
								},
							}),
						)}
					</Portal>
				)}
			</For>
			<For each={[...islands().keys()]}>
				{(key) => (
					<IslandPortal
						island={() => islands().get(key)}
						islands={props.islands}
					/>
				)}
			</For>
		</>
	)
}

function IslandPortal(props: {
	island: () => Mounted | undefined
	islands: MarkdownIslands | undefined
}) {
	const data = createMemo(() => props.island()?.data)
	const content = createMemo(() => props.island()?.content)
	const definition = createMemo(() => {
		const island = props.island()
		return island === undefined ? undefined : props.islands?.[island.name]
	})
	const accepted = createMemo(() => {
		const current = definition()
		const value = data()
		return (
			current !== undefined &&
			value !== undefined &&
			(current.accepts?.(value) ?? true)
		)
	})
	// One component per key: re-created only when its definition, its portal
	// target or its acceptance changes, never for new data or surrounding text.
	const view = createMemo(() => {
		const current = definition()
		const target = content()
		if (current === undefined || target === undefined || !accepted())
			return null
		// Once the key is gone the component is being disposed: keep its last data.
		let last = untrack(data)!
		// The component reads its data through this accessor, in its own scopes.
		const read = () => (last = data() ?? last)
		const node = untrack(() => current.render(read))
		return node == null ? null : { node, target }
	})
	createEffect(
		() => ({ fallback: props.island()?.fallback, shown: view() !== null }),
		({ fallback, shown }) => {
			if (fallback === undefined) return
			fallback.toggleAttribute('hidden', shown)
			return () => fallback.removeAttribute('hidden')
		},
	)
	// Keyed: a new portal target (or component) remounts the portal.
	return (
		<Show when={view()} keyed>
			{(current) => <Portal mount={current.target}>{current.node}</Portal>}
		</Show>
	)
}
