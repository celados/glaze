/** Case-owned DOM contracts: catch small geometry/paint defects below the pixel threshold. */
export function installRadialOracle(root: Node & ParentNode) {
	const hash = (value: unknown) => {
		const text = JSON.stringify(value)
		let code = 2166136261
		for (let i = 0; i < text.length; i++)
			code = Math.imul(code ^ text.charCodeAt(i), 16777619)
		return (code >>> 0).toString(16)
	}
	const set = (host: Element, name: string, value: unknown) => {
		// The oracle compares host attribute names, not their values.
		const next = `${name}-${hash(value)}`
		for (const attribute of Array.from(host.attributes))
			if (attribute.name.startsWith(`${name}-`) && attribute.name !== next)
				host.removeAttribute(attribute.name)
		if (!host.hasAttribute(next)) host.setAttribute(next, '')
	}
	// Browser colour serialization differs for light-dark() and direct OKLCH.
	// Compare the actual sRGB paint bytes rather than the spelling of the colour.
	const canvas = document.createElement('canvas')
	canvas.width = canvas.height = 1
	const context = canvas.getContext('2d', { willReadFrequently: true })!
	const colors = new Map<string, string>()
	const paint = (value: string) => {
		if (value === 'none' || value.startsWith('url(')) return value
		const cached = colors.get(value)
		if (cached) return cached
		context.clearRect(0, 0, 1, 1)
		context.fillStyle = value
		context.fillRect(0, 0, 1, 1)
		const result = Array.from(context.getImageData(0, 0, 1, 1).data).join(',')
		colors.set(value, result)
		return result
	}
	const capture = () => {
		const host = root.querySelector('[data-effect-radial], [data-gc-radial]')
		if (!host) return
		const nodes = Array.from(
			host.querySelectorAll('[data-radial-svg] *'),
		).filter((el) => !el.matches('[data-radial-cursor]'))
		set(
			host,
			'data-oracle-geometry',
			nodes.map((el) => [
				el.tagName,
				...[
					'd',
					'r',
					'cx',
					'cy',
					'x',
					'y',
					'x1',
					'y1',
					'x2',
					'y2',
					'width',
					'height',
					'viewBox',
				].map((key) => el.getAttribute(key)),
			]),
		)
		set(
			host,
			'data-oracle-paint',
			nodes.map((el) => {
				const css = getComputedStyle(el)
				return [
					paint(css.fill),
					paint(css.stroke),
					css.strokeWidth,
					css.strokeDasharray,
					el.getAttribute('opacity'),
					el.getAttribute('stop-color'),
					el.getAttribute('stop-opacity'),
				]
			}),
		)
		set(
			host,
			'data-oracle-labels',
			Array.from(host.querySelectorAll('svg text'), (el) => [
				el.textContent,
				el.getAttribute('transform'),
				getComputedStyle(el).fontSize,
				getComputedStyle(el).textAnchor,
			]),
		)

		const center = host.querySelector('[data-radial-center]')
		if (center)
			set(host, 'data-oracle-center', [
				center.querySelector('[role=img]')?.getAttribute('aria-label'),
				center.querySelector(':scope > div > span:last-child')?.textContent,
				center.querySelector(':scope > span')?.textContent,
			])
		set(
			host,
			'data-oracle-legend',
			Array.from(host.querySelectorAll('button'), (button) =>
				button.textContent?.replace(/\s+/g, ' ').trim(),
			),
		)
		const ping = host.querySelector('[data-radial-now] > circle:first-child')
		if (ping) {
			const css = getComputedStyle(ping)
			set(host, 'data-oracle-ping', [
				css.animationDuration,
				css.animationTimingFunction,
				css.animationIterationCount,
			])
		}
	}
	const observer = new MutationObserver((records) => {
		if (
			records.some(
				(record) =>
					!(
						record.target instanceof Element &&
						record.target.matches('[data-radial-cursor]')
					),
			)
		)
			capture()
	})
	observer.observe(root, {
		subtree: true,
		childList: true,
		characterData: true,
		attributes: true,
		attributeFilter: [
			'd',
			'r',
			'cx',
			'cy',
			'x',
			'y',
			'x1',
			'y1',
			'x2',
			'y2',
			'width',
			'height',
			'viewBox',
			'fill',
			'stroke',
			'stroke-width',
			'stroke-dasharray',
			'class',
			'opacity',
			'stop-color',
			'stop-opacity',
		],
	})
	capture()
	let frame = 0
	let previous: Animation | null = null
	/** The generic oracle pauses one entrance. Keep the chart's concurrent bin fades on that same clock. */
	const clock = () => {
		const host = root.querySelector('[data-effect-radial], [data-gc-radial]')
		const selected =
			(window as Window & { __oracleEntranceAnim?: Animation | null })
				.__oracleEntranceAnim ?? null
		if (host && selected) {
			const animations = host
				.getAnimations({ subtree: true })
				.filter(
					(animation) =>
						animation instanceof Animation &&
						!(animation instanceof CSSAnimation),
				)
			set(
				host,
				'data-oracle-entrance',
				animations.map((animation) => {
					const timing = animation.effect?.getTiming()
					return [
						timing?.duration,
						timing?.delay,
						timing?.easing,
						animation.effect instanceof KeyframeEffect
							? animation.effect
									.getKeyframes()
									.map((key) => [key.offset, key.opacity])
							: [],
					]
				}),
			)
			for (const animation of animations)
				if (animation !== selected) {
					animation.pause()
					animation.currentTime = selected.currentTime
				}
		} else if (host && previous) {
			for (const animation of host.getAnimations({ subtree: true }))
				if (!(animation instanceof CSSAnimation)) animation.finish()
		}
		previous = selected
		frame = requestAnimationFrame(clock)
	}
	frame = requestAnimationFrame(clock)
	return () => {
		observer.disconnect()
		cancelAnimationFrame(frame)
	}
}
