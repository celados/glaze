// A press-drag-release on a chart host, dispatched from the page on animation frames. The oracle's steps move a pointer but cannot hold a button,
// and a drag (the segment selection, the brush window) needs one: a case page puts this behind a button and the step clicks it. Both sides run the same
// frames, so a traced step lines up frame for frame. Mouse and pointer events are fired in a real press's order (pointer first), `view` set for d3-brush.
type Point = readonly [number, number]

const hosts = (): Element[] => [
	...document.querySelectorAll('[data-bkm-kit], [data-gc-kit]'),
]

export function syntheticDrag(
	hostIndex: number,
	from: Point,
	to: Point,
	frames = 40,
	hold = 20,
): void {
	const host = hosts()[hostIndex]
	if (!host) return
	const box = host.getBoundingClientRect()
	const at = ([fx, fy]: Point) => ({
		x: box.x + box.width * fx,
		y: box.y + box.height * fy,
	})
	const fire = (type: string, p: { x: number; y: number }, buttons: number) => {
		const target = document.elementFromPoint(p.x, p.y) ?? document.body
		const init = {
			bubbles: true,
			cancelable: true,
			composed: true,
			clientX: p.x,
			clientY: p.y,
			button: 0,
			buttons,
			view: window,
		}
		target.dispatchEvent(
			new PointerEvent(`pointer${type}`, {
				...init,
				pointerId: 1,
				pointerType: 'mouse',
				isPrimary: true,
			}),
		)
		target.dispatchEvent(new MouseEvent(`mouse${type}`, init))
	}
	let frame = 0
	const tick = (): void => {
		if (frame === 0) fire('down', at(from), 1)
		else if (frame <= frames) {
			const f = frame / frames
			fire(
				'move',
				at([from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f]),
				1,
			)
		} else if (frame === frames + hold) {
			fire('up', at(to), 0)
			return
		}
		frame++
		requestAnimationFrame(tick)
	}
	requestAnimationFrame(tick)
}
