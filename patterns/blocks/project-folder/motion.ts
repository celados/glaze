import { bindPersistentLayer } from '@ui-sdk/core'
import { animate, type AnimationPlaybackControls } from 'motion'

import { layoutSpring } from '../../shared/presets'
export function attachProjectFolder(
	root: HTMLElement,
	options: {
		state: () => boolean
		onController: (controller: { sync: () => void }) => void
	},
) {
	const reduce = matchMedia('(prefers-reduced-motion: reduce)'),
		animations = new Map<Element, AnimationPlaybackControls>()
	let initialized = false
	const sync = () => {
		const open = options.state(),
			files = Array.from(
				root.querySelectorAll<HTMLElement>('[data-folder-file]'),
			)
		const run = (node: HTMLElement, target: Record<string, number>) => {
			animations.get(node)?.stop()
			animations.set(
				node,
				animate(
					node,
					target,
					!initialized || reduce.matches ? { duration: 0 } : layoutSpring,
				),
			)
		}
		files.forEach((file, index) => {
			const offset = index - (files.length - 1) / 2,
				distance = Math.abs(offset),
				scale = distance === 0 ? 1.04 : distance === 1 ? 0.95 : 0.88,
				opacity = distance === 0 ? 1 : distance === 1 ? 0.78 : 0.58
			file.style.zIndex = String(10 - distance)
			run(file, {
				x: offset * 44 * (open && !reduce.matches ? 1.4 : 1),
				y:
					8 - Math.max(0, 2 - distance) * 8 - (open && !reduce.matches ? 8 : 0),
				rotate: offset * 6 * (open && !reduce.matches ? 1.3 : 1),
				scale: scale * (open && !reduce.matches ? 1.02 : 1),
				opacity: Math.min(1, opacity + (open ? 0.18 : 0)),
			})
		})
		const back = root.querySelector<HTMLElement>('[data-folder-back]'),
			front = root.querySelector<HTMLElement>('[data-folder-front]')
		if (back) run(back, { rotateX: open && !reduce.matches ? 15 : 0 })
		if (front) run(front, { rotateX: open && !reduce.matches ? -25 : 0 })
		initialized = true
	}
	options.onController({ sync })
	reduce.addEventListener('change', sync)
	sync()
	return () => {
		reduce.removeEventListener('change', sync)
		animations.forEach((animation) => animation.stop())
	}
}
// Snapshots carry paint between the folder in the page and the dialog's grid
// in the top layer while each content node keeps one live owner. The copies fly
// in a layer of their own that UI SDK keeps above every modal
// (`bindPersistentLayer`), so they show over the opening dialog and over the
// page as it closes.
type TransferPaint = {
	node: HTMLElement
	id: string
	left: number
	top: number
	width: number
	height: number
	rotate: number
	scale: number
	opacity: number
	borderRadius: string
}
function readPaint(source: HTMLElement): TransferPaint {
	const rect = source.getBoundingClientRect(),
		style = getComputedStyle(source),
		matrix =
			style.transform === 'none'
				? new DOMMatrixReadOnly()
				: new DOMMatrixReadOnly(style.transform),
		width = source.offsetWidth,
		height = source.offsetHeight
	return {
		node: source.cloneNode(true) as HTMLElement,
		id: source.dataset.folderTransfer!,
		left: rect.left + (rect.width - width) / 2,
		top: rect.top + (rect.height - height) / 2,
		width,
		height,
		rotate: (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI,
		scale: Math.hypot(matrix.a, matrix.b),
		opacity: Number(style.opacity),
		borderRadius: style.borderRadius,
	}
}
function createFlightLayer() {
	const layer = document.createElement('div')
	layer.popover = 'manual'
	layer.setAttribute('aria-hidden', 'true')
	layer.inert = true
	// The browser's popover box off: the copies keep their own fixed position.
	Object.assign(layer.style, {
		inset: 'auto',
		width: '0',
		height: '0',
		margin: '0',
		padding: '0',
		border: '0',
		overflow: 'visible',
		background: 'none',
	})
	document.body.appendChild(layer)
	layer.showPopover()
	const release = bindPersistentLayer(layer)
	return {
		layer,
		remove: () => {
			release()
			layer.remove()
		},
	}
}
export function createFolderTransfer() {
	let flight: ReturnType<typeof createFlightLayer> | undefined
	let saved: TransferPaint[] = [],
		active: { paint: TransferPaint; target?: HTMLElement }[] = [],
		animations: AnimationPlaybackControls[] = [],
		frame = 0,
		revision = 0
	const clear = () => {
		revision++
		if (frame) cancelAnimationFrame(frame)
		animations.forEach((animation) => animation.stop())
		animations = []
		active.forEach((item) => {
			item.paint.node.remove()
			if (item.target) item.target.style.visibility = ''
		})
		active = []
		flight?.remove()
		flight = undefined
	}
	// Only querying: a Workers app's merged runtime `Element` (glaze#137) is not
	// assignable to the whole ParentNode.
	type Scope = Pick<ParentNode, 'querySelectorAll'>
	const remember = (scope: Scope) => {
		saved = Array.from(
			scope.querySelectorAll<HTMLElement>('[data-folder-transfer]'),
		)
			.filter(
				(node) =>
					node.childElementCount > 0 && node.getBoundingClientRect().width > 0,
			)
			.map(readPaint)
	}
	const begin = () => {
		if (active.length) saved = active.map((item) => readPaint(item.paint.node))
		clear()
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
		if (saved.length) flight = createFlightLayer()
		active = saved.map((paint) => {
			const node = paint.node.cloneNode(true) as HTMLElement
			node.removeAttribute('id')
			node.inert = true
			node.setAttribute('aria-hidden', 'true')
			Object.assign(node.style, {
				position: 'fixed',
				left: `${paint.left}px`,
				top: `${paint.top}px`,
				width: `${paint.width}px`,
				height: `${paint.height}px`,
				margin: '0',
				transformOrigin: 'center',
				transform: `rotate(${paint.rotate}deg) scale(${paint.scale})`,
				opacity: String(paint.opacity),
				pointerEvents: 'none',
			})
			flight!.layer.appendChild(node)
			return { paint: { ...paint, node } }
		})
	}
	const capture = (scope: Scope) => {
		remember(scope)
		begin()
	}
	const play = (scope: Scope) =>
		new Promise<void>((resolve) => {
			const current = revision
			frame = requestAnimationFrame(() => {
				if (current !== revision) {
					resolve()
					return
				}
				const pending: PromiseLike<unknown>[] = []
				for (const item of active) {
					const target = Array.from(
						scope.querySelectorAll<HTMLElement>('[data-folder-transfer]'),
					).find(
						(node) =>
							node.dataset.folderTransfer === item.paint.id &&
							node.getBoundingClientRect().width > 0,
					)
					if (!target) {
						item.paint.node.remove()
						continue
					}
					const paint = readPaint(target)
					target.style.visibility = 'hidden'
					item.target = target
					const animation = animate(
						item.paint.node,
						{
							left: paint.left,
							top: paint.top,
							width: paint.width,
							height: paint.height,
							rotate: [item.paint.rotate, paint.rotate],
							scale: [item.paint.scale, paint.scale],
							opacity: paint.opacity,
							borderRadius: paint.borderRadius,
						},
						layoutSpring,
					)
					animations.push(animation)
					pending.push(animation.then(() => {}))
				}
				void Promise.all(pending).then(() => {
					if (current === revision) {
						clear()
						remember(scope)
					}
					resolve()
				})
			})
		})
	return {
		capture,
		remember,
		begin,
		play,
		dispose: clear,
		hasActive: () => active.length > 0,
	}
}
