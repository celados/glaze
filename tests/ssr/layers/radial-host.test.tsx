import { expect, test, vi } from 'vitest'

import {
	mountRadialHost,
	type RadialFrame,
} from '../../../src/motion/chart/radial-host'

const angle = vi.hoisted(() => ({
	get: vi.fn(() => 0),
	set: vi.fn(),
	jump: vi.fn(),
	on: () => () => {},
	stop: () => {},
	destroy: () => {},
}))
vi.mock('motion-dom', () => ({
	attachSpring: () => () => {},
	motionValue: () => angle,
}))

test('radial keeps one pending spring target and cancels it for jumps, preference changes and disposal', () => {
	const pending = new Map<number, FrameRequestCallback>()
	let requestId = 0
	const preference = Object.assign(new EventTarget(), { matches: false })
	const window = {
		matchMedia: () => preference,
		requestAnimationFrame: (callback: FrameRequestCallback) => {
			pending.set(++requestId, callback)
			return requestId
		},
		cancelAnimationFrame: (id: number) => pending.delete(id),
	}
	const svg = Object.assign(new EventTarget(), {
		querySelector: () => null,
		querySelectorAll: () => [],
	})
	const timeline = { currentTime: 0 }
	const host = {
		ownerDocument: { defaultView: window, timeline },
		querySelector: () => svg,
	} as unknown as HTMLElement
	const flush = () => {
		const callbacks = [...pending.values()]
		pending.clear()
		for (const callback of callbacks) callback(0)
	}
	const initial: RadialFrame = {
		start: 0,
		end: 2 * Math.PI,
		count: 4,
		inner: 10,
		outer: 100,
		hitInner: 10,
		hitOuter: 100,
		angular: false,
		full: true,
		now: 3,
		animate: false,
		hover: null,
		series: null,
	}
	const controller = mountRadialHost(host, initial, () => {})
	flush()

	const animated = { ...initial, animate: true }
	controller.update({ ...animated, hover: 0 }, true)
	controller.update({ ...animated, hover: 2 }, false)
	expect(pending.size).toBe(1)
	// The active spring may have advanced since the frame was scheduled.
	angle.get.mockReturnValue(Math.PI)
	flush()
	expect(angle.set).toHaveBeenCalledExactlyOnceWith(1.25 * Math.PI)

	controller.update({ ...animated, hover: 0 }, false)
	timeline.currentTime += 1000 / 60
	controller.update({ ...animated, hover: 1 }, false)
	expect(pending.size).toBe(0)
	expect(angle.set).toHaveBeenLastCalledWith(0.75 * Math.PI)

	controller.update({ ...animated, hover: 3 }, false)
	controller.update({ ...initial, hover: 1 }, false)
	expect(pending.size).toBe(0)
	expect(angle.jump).toHaveBeenLastCalledWith(0.75 * Math.PI)

	controller.update({ ...animated, hover: 1 }, false)
	preference.matches = true
	preference.dispatchEvent(new Event('change'))
	expect(pending.size).toBe(0)
	expect(angle.jump).toHaveBeenLastCalledWith(0.75 * Math.PI)

	preference.matches = false
	preference.dispatchEvent(new Event('change'))
	expect(pending.size).toBe(1)
	controller.destroy()
	expect(pending.size).toBe(0)
})
