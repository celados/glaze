export type VisualEnvironment = {
	dark: boolean
	reduced: boolean
	visible: boolean
}

/**
 * Ancestor styles own the palette; OS preference alone misses scoped Glaze
 * themes.
 */
export function observeVisualEnvironment(
	element: HTMLElement,
	change: (environment: VisualEnvironment) => void,
) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const prefersDark = matchMedia('(prefers-color-scheme: dark)')
	let intersecting = true
	// `light dark` (a `system` theme following the OS) resolves by preference.
	const isDark = () => {
		const schemes = getComputedStyle(element).colorScheme.split(' ')
		return (
			schemes.includes('dark') &&
			(!schemes.includes('light') || prefersDark.matches)
		)
	}
	const update = () =>
		change({
			dark: isDark(),
			reduced: reduced.matches,
			visible: intersecting && document.visibilityState !== 'hidden',
		})
	const observer = new MutationObserver(update)
	for (
		let ancestor: HTMLElement | null = element;
		ancestor;
		ancestor = ancestor.parentElement
	) {
		observer.observe(ancestor, {
			attributes: true,
			attributeFilter: ['class', 'style', 'data-theme'],
		})
	}
	const intersection = new IntersectionObserver(([entry]) => {
		intersecting = entry.isIntersecting
		update()
	})
	intersection.observe(element)
	reduced.addEventListener('change', update)
	prefersDark.addEventListener('change', update)
	document.addEventListener('visibilitychange', update)
	update()
	return () => {
		observer.disconnect()
		intersection.disconnect()
		reduced.removeEventListener('change', update)
		prefersDark.removeEventListener('change', update)
		document.removeEventListener('visibilitychange', update)
	}
}
