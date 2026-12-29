export type MessageRailItem = {
	id: string
	label: string
	description?: string
	ariaLabel: string
}
export type MessageScrollerController = {
	sync: () => void
	scrollToItem: (id: string) => void
	/** Glide to the end and follow new output again. */
	scrollToEnd: () => void
}

/** Keys that scroll a focused region: the ones that interrupt a glide. */
const SCROLL_KEYS = new Set([
	'ArrowUp',
	'ArrowDown',
	'PageUp',
	'PageDown',
	'Home',
	'End',
	' ',
])
export type MessageScrollerMotionOptions = {
	followOutput: () => boolean
	followThreshold: () => number
	smooth: () => boolean
	navigation: () => boolean
	/** A new user turn glides to `peek` px under the top and its reply grows beneath it. */
	anchorTurns: () => boolean
	peek: () => number
	onAtEndChange: (atEnd: boolean) => void
	onFollowChange: (following: boolean) => void
	onRailChange: (
		items: MessageRailItem[],
		activeId: string,
		overflowing: boolean,
	) => void
	onController: (controller: MessageScrollerController) => void
}
function truncate(text: string, limit: number) {
	if (text.length <= limit) return text
	const excerpt = text.slice(0, limit),
		boundary = excerpt.lastIndexOf(' ')
	return `${excerpt.slice(0, boundary > limit * 0.65 ? boundary : limit).trim()}…`
}
function textOf(message: HTMLElement) {
	const surface =
		message.querySelector<HTMLElement>(
			'[data-slot="message-bubble-content"]',
		) ??
		message.querySelector<HTMLElement>('[data-slot="message-content"]') ??
		message
	return (surface.textContent ?? '').replace(/\s+/g, ' ').trim()
}
function previewOf(message: HTMLElement, response?: HTMLElement) {
	const text = textOf(message)
	if (!text) return { label: 'Message', description: undefined }
	if (text.length <= 56) {
		const responseText = response ? textOf(response) : ''
		return {
			label: text,
			description: responseText ? truncate(responseText, 88) : undefined,
		}
	}
	const excerpt = text.slice(0, 56),
		boundary = excerpt.lastIndexOf(' '),
		end = boundary > 56 * 0.65 ? boundary : 56,
		responseText = response ? textOf(response) : text.slice(end).trim()
	return {
		label: `${text.slice(0, end).trim()}…`,
		description: responseText ? truncate(responseText, 88) : undefined,
	}
}
/**
 * BeUI MessageScroller policy with DOM identity retained across streamed text
 * updates.
 */
export function attachMessageScroller(
	viewport: HTMLElement,
	content: HTMLElement,
	options: MessageScrollerMotionOptions,
) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
		ids = new WeakMap<HTMLElement, string>()
	let following = options.followOutput(),
		lastFollow = following,
		programmatic = false,
		scrollTimer = 0,
		autoScrollFrame = 0,
		followFrame = 0,
		railFrame = 0,
		idCounter = 0,
		targets = new Map<string, HTMLElement>(),
		items: MessageRailItem[] = [],
		active = '',
		overflowing = false,
		atEnd = true,
		ready = false,
		anchor: HTMLElement | null = null,
		disposed = false
	// Under the content: gives an anchored turn room to sit at the top while its reply is short.
	const spacer = document.createElement('div')
	spacer.setAttribute('aria-hidden', 'true')
	spacer.style.flexShrink = '0'
	const notify = () => {
		if (!disposed) options.onRailChange(items, active, overflowing)
	}
	const updateAtEnd = () => {
		const next =
			viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <=
			options.followThreshold()
		if (next === atEnd) return
		atEnd = next
		options.onAtEndChange(next)
	}
	// The spacer's height keeps the anchored turn reachable at `peek` px under the top edge.
	const sizeSpacer = () => {
		let height = 0
		if (anchor && content.contains(anchor)) {
			const contentRect = content.getBoundingClientRect(),
				anchorTop =
					content.offsetTop +
					anchor.getBoundingClientRect().top -
					contentRect.top,
				padding =
					Number.parseFloat(getComputedStyle(viewport).paddingBottom) || 0,
				contentEnd = content.offsetTop + content.offsetHeight + padding
			height = Math.max(
				0,
				anchorTop - options.peek() + viewport.clientHeight - contentEnd,
			)
		}
		spacer.style.height = `${height}px`
	}
	const setFollowing = (value: boolean) => {
		if (following === value) return
		following = value
		options.onFollowChange(value)
	}
	const scrollTo = (top: number, behavior: ScrollBehavior) => {
		programmatic = true
		if (typeof viewport.scrollTo === 'function')
			viewport.scrollTo({ top, behavior })
		else viewport.scrollTop = top
		clearTimeout(scrollTimer)
		cancelAnimationFrame(autoScrollFrame)
		if (behavior === 'smooth')
			scrollTimer = window.setTimeout(() => {
				programmatic = false
			}, 320)
		else {
			// Native scroll delivery follows layout. Keep its event guarded through the rail-padding resize.
			autoScrollFrame = requestAnimationFrame(() => {
				autoScrollFrame = requestAnimationFrame(() => {
					programmatic = false
				})
			})
		}
	}
	const behavior = () =>
		reduced.matches || !options.smooth() ? 'auto' : 'smooth'
	const scrollToEnd = (kind: ScrollBehavior) =>
		scrollTo(viewport.scrollHeight, kind)
	const updateActive = () => {
		if (!options.navigation() || targets.size === 0) return
		const entries = [...targets],
			distance =
				viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight
		let next = entries[0][0]
		if (viewport.scrollTop > options.followThreshold()) {
			if (distance <= options.followThreshold()) next = entries.at(-1)![0]
			else {
				const bounds = viewport.getBoundingClientRect(),
					center = bounds.top + bounds.height / 2
				let nearest = Infinity
				for (const [id, element] of entries) {
					const rect = element.getBoundingClientRect(),
						delta = Math.abs(rect.top + rect.height / 2 - center)
					if (delta < nearest) {
						nearest = delta
						next = id
					}
				}
			}
		}
		if (active !== next) {
			active = next
			notify()
		}
	}
	const syncRail = () => {
		if (!options.navigation()) {
			if (items.length || overflowing) {
				targets.clear()
				items = []
				active = ''
				overflowing = false
				notify()
			}
			return
		}
		const messages = Array.from(
				content.querySelectorAll<HTMLElement>('[data-slot="message"]'),
			),
			nextTargets = new Map<string, HTMLElement>()
		const nextItems = messages.map((message, index) => {
			let id = ids.get(message)
			if (!id) {
				id = `message-rail-${++idCounter}`
				ids.set(message, id)
			}
			nextTargets.set(id, message)
			const sender = message.dataset.from ?? 'conversation',
				response =
					sender === 'user'
						? messages
								.slice(index + 1)
								.find((candidate) => candidate.dataset.from === 'assistant')
						: undefined
			return {
				id,
				...previewOf(message, response),
				ariaLabel: `Go to ${sender} message ${index + 1} of ${messages.length}`,
			}
		})
		targets = nextTargets
		const changed =
				items.length !== nextItems.length ||
				items.some((item, index) => {
					const next = nextItems[index]
					return (
						item.id !== next.id ||
						item.label !== next.label ||
						item.description !== next.description ||
						item.ariaLabel !== next.ariaLabel
					)
				}),
			nextOverflow =
				viewport.scrollHeight > viewport.clientHeight + 1 && messages.length > 1
		if (changed || overflowing !== nextOverflow) {
			if (changed) items = nextItems
			overflowing = nextOverflow
			notify()
		}
	}
	const schedule = () => {
		cancelAnimationFrame(railFrame)
		railFrame = requestAnimationFrame(() => {
			syncRail()
			updateActive()
		})
	}
	const handleScroll = () => {
		updateAtEnd()
		if (programmatic) return
		setFollowing(
			viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <=
				options.followThreshold(),
		)
		updateActive()
	}
	// The reader takes over: a glide in flight stops where it is, and the next
	// scroll event reads from the real position whether the view still follows.
	const leave = () => {
		if (programmatic && typeof viewport.scrollTo === 'function')
			viewport.scrollTo({ top: viewport.scrollTop, behavior: 'instant' })
		programmatic = false
		clearTimeout(scrollTimer)
		cancelAnimationFrame(autoScrollFrame)
	}
	const key = (event: KeyboardEvent) => {
		if (SCROLL_KEYS.has(event.key)) leave()
	}
	const scrollToEndFollowing = () => {
		setFollowing(true)
		scrollToEnd(behavior())
	}
	const scrollToItem = (id: string) => {
		const target = targets.get(id)
		if (!target) return
		active = id
		notify()
		if (items.at(-1)?.id === id) {
			setFollowing(true)
			scrollToEnd(behavior())
			return
		}
		setFollowing(false)
		const bounds = viewport.getBoundingClientRect(),
			rect = target.getBoundingClientRect()
		scrollTo(
			viewport.scrollTop +
				rect.top -
				bounds.top -
				(viewport.clientHeight - rect.height) / 2,
			behavior(),
		)
	}
	const sync = () => {
		const next = options.followOutput()
		if (next !== lastFollow) {
			following = next
			lastFollow = next
			cancelAnimationFrame(followFrame)
			if (next) followFrame = requestAnimationFrame(() => scrollToEnd('auto'))
		}
		schedule()
	}
	// The spacer is sized against the viewport, so a viewport that grows or
	// shrinks (a resizable chat panel) re-sizes it and keeps the anchor, as new
	// content does.
	const resized = () => {
			schedule()
			sizeSpacer()
			if (options.followOutput() && following) scrollToEnd(behavior())
			updateAtEnd()
		},
		contentResize = new ResizeObserver(resized),
		viewportResize = new ResizeObserver(resized),
		mutations = new MutationObserver((records) => {
			schedule()
			if (!ready || !options.anchorTurns()) return
			for (const record of records)
				for (const node of record.addedNodes) {
					if (!(node instanceof HTMLElement)) continue
					const turn = node.matches('[data-slot="message"][data-from="user"]')
						? node
						: node.querySelector<HTMLElement>(
								'[data-slot="message"][data-from="user"]',
							)
					if (!turn) continue
					anchor = turn
					sizeSpacer()
					scrollToEndFollowing()
				}
			if (anchor && !content.contains(anchor)) {
				anchor = null
				sizeSpacer()
			}
		})
	contentResize.observe(content)
	viewportResize.observe(viewport)
	mutations.observe(content, {
		childList: true,
		characterData: true,
		subtree: true,
	})
	content.after(spacer)
	viewport.addEventListener('scroll', handleScroll)
	viewport.addEventListener('wheel', leave)
	viewport.addEventListener('touchstart', leave)
	viewport.addEventListener('pointerdown', leave)
	viewport.addEventListener('keydown', key)
	// Install rail padding before the initial follow: its narrower transcript can grow by a line.
	syncRail()
	updateActive()
	if (following) followFrame = requestAnimationFrame(() => scrollToEnd('auto'))
	schedule()
	updateAtEnd()
	// Rows that mount with the scroller are history: no glide, no spacer.
	requestAnimationFrame(() => {
		ready = true
	})
	options.onController({
		sync,
		scrollToItem,
		scrollToEnd: scrollToEndFollowing,
	})
	return () => {
		disposed = true
		spacer.remove()
		cancelAnimationFrame(followFrame)
		cancelAnimationFrame(railFrame)
		cancelAnimationFrame(autoScrollFrame)
		clearTimeout(scrollTimer)
		contentResize.disconnect()
		viewportResize.disconnect()
		mutations.disconnect()
		viewport.removeEventListener('scroll', handleScroll)
		viewport.removeEventListener('wheel', leave)
		viewport.removeEventListener('touchstart', leave)
		viewport.removeEventListener('pointerdown', leave)
		viewport.removeEventListener('keydown', key)
	}
}
