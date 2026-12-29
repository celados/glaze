import type { JSX } from '@solidjs/web'

import {
	createSignal,
	createUniqueId,
	onCleanup,
	onSettled,
	omit,
} from 'solid-js'

import { useOptionalLightboxItemContext } from './item-context'
import { LightboxMediaDataAttributes } from './lightbox-data-attributes'
import {
	LightboxMediaContext,
	type LightboxMediaContextValue,
} from './media-context'
import { ensureLibrarySheet } from './vt-style-sheets'

/** Once-per-document marker for the CSSOM fill sheet. */
const MEDIA_FILL_MARKER = 'data-ramka-media-fill'

export interface LightboxMediaProps extends Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'ref' | 'style'
> {
	ref?: (el: HTMLDivElement) => void
	style?: JSX.CSSProperties
	/**
	 * Intrinsic pixel width of the media (like Next.js `<Image width>`). With
	 * `height`, applies a structural inscribed fit-box. When omitted, dims are
	 * taken from the child `<img>`'s HTML `width`/`height` if present.
	 */
	width?: number
	/** Intrinsic pixel height of the media. */
	height?: number
}

function dimsFromImg(
	img: HTMLImageElement,
): { width: number; height: number } | null {
	const w = Number(img.getAttribute('width')) || img.naturalWidth
	const h = Number(img.getAttribute('height')) || img.naturalHeight
	if (!(w > 0 && h > 0)) return null
	return { width: w, height: h }
}

function fitBoxStyle(width: number, height: number): JSX.CSSProperties {
	const ratio = width / height
	return {
		// Explicit size (not max-* alone): a non-replaced grid with width/height auto
		// won't grow to fill Zoom, only the cqw/cqh formula letterboxes correctly.
		// Resolves against Zoom's size container (padding box).
		width: `min(100cqw, calc(100cqh * ${ratio}))`,
		'aspect-ratio': `${width} / ${height}`,
	}
}

/**
 * Structural fill for a direct media child. HTML `width`/`height` are
 * presentational hints that defeat Grid stretch; this author rule beats them.
 * `min-width/min-height: 0` overrides Grid's default `min-*: auto` so a broken
 * WebKit `<img>` cannot overflow the fit-box. `:not(#_)` adds id-level
 * specificity so consumer CSS cannot collapse the fit-box. Constant rule text,
 * adopted once per document.
 */
const MEDIA_FILL_HOST = '[data-ramka-media]:not(#_)'
const MEDIA_FILL_CSS =
	`${MEDIA_FILL_HOST} > img:not([data-ramka-media-poster]),` +
	`${MEDIA_FILL_HOST} > video,${MEDIA_FILL_HOST} > canvas{` +
	`width:100%;height:100%;min-width:0;min-height:0;` +
	`}`

/**
 * Sized destination media host. Morph target + placeholder canvas container by
 * contract: place an `<img>`, `<video>` or `<canvas>` inside (not chrome).
 * Prefer nesting under `LightboxZoom` (a size container for `cqw` / `cqh`).
 * `width` / `height` are structural (correct morph box); direct media children
 * fill the fit-box. Discovers the primary `<img>` (direct child preferred) and
 * wires the Item's `imageRef` for decode / thumbnail placeholder paint.
 */
export function LightboxMedia(props: LightboxMediaProps) {
	const item = useOptionalLightboxItemContext()
	const others = omit(
		props,
		'ref',
		'style',
		'children',
		'id',
		'width',
		'height',
	)
	const autoId = createUniqueId()

	let host: HTMLDivElement | null = null
	const [placeholder, setPlaceholder] = createSignal(false)
	const [element, setElement] = createSignal<HTMLElement | null>(null)
	const [autoDims, setAutoDims] = createSignal<{
		width: number
		height: number
	} | null>(null)
	let wiredImage: HTMLImageElement | null = null
	let managedPoster: HTMLImageElement | null = null

	const width = () => props.width ?? autoDims()?.width
	const height = () => props.height ?? autoDims()?.height
	const hasFitBox = () => {
		const w = width()
		const h = height()
		return !!(w && h && w > 0 && h > 0)
	}

	// Adopted once per document and never removed: every `adoptedStyleSheets`
	// change is a full-document restyle in WebKit. Before any effect measures.
	ensureLibrarySheet(MEDIA_FILL_MARKER, () => MEDIA_FILL_CSS)

	const clearManagedPoster = () => {
		if (!managedPoster) return
		managedPoster.remove()
		managedPoster = null
	}

	const unwireImage = () => {
		if (!wiredImage) return
		item?.imageRef(null)
		wiredImage = null
	}

	// Discover primary <img> for placeholder / decode; prefer a direct child.
	// Video-only: synthesize a sized poster <img> from `video.poster` so the
	// open-morph bridge has a decode/paint target without a fake consumer ref.
	const syncImage = () => {
		if (!host || !item) return

		const isManaged = (n: Element | null) => n === managedPoster
		const direct = Array.from(host.children).find(
			(n): n is HTMLImageElement =>
				n instanceof HTMLImageElement && !isManaged(n),
		)
		const nested = Array.from(host.querySelectorAll('img')).find(
			(n) => !isManaged(n),
		)
		const img = direct ?? nested ?? null

		if (img) {
			clearManagedPoster()
			const next = dimsFromImg(img)
			const prev = autoDims()
			if (!(prev?.width === next?.width && prev?.height === next?.height))
				setAutoDims(next)
			if (img !== wiredImage) {
				wiredImage = img
				item.imageRef(img)
			}
			return
		}

		const video = host.querySelector('video')
		const poster = video?.getAttribute('poster') || video?.poster || ''
		if (video && poster) {
			let managed = managedPoster
			if (!managed) {
				managed = document.createElement('img')
				managed.setAttribute('data-ramka-media-poster', '')
				managed.alt = ''
				managed.setAttribute('aria-hidden', 'true')
				const s = managed.style
				s.position = 'absolute'
				s.inset = '0'
				s.width = '100%'
				s.height = '100%'
				s.opacity = '0'
				s.pointerEvents = 'none'
				host.insertBefore(managed, host.firstChild)
				managedPoster = managed
			}
			const cs = getComputedStyle(video)
			managed.style.objectFit = cs.objectFit === 'contain' ? 'contain' : 'cover'
			managed.style.objectPosition = cs.objectPosition || 'center'
			if (managed.getAttribute('src') !== poster) {
				managed.src = poster
			}
			if (autoDims() !== null) setAutoDims(null)
			if (managed !== wiredImage) {
				wiredImage = managed
				item.imageRef(managed)
			}
			return
		}

		clearManagedPoster()
		if (autoDims() !== null) setAutoDims(null)
		unwireImage()
	}

	onSettled(() => {
		syncImage()
		const node = host
		if (!node) return
		const mo = new MutationObserver(syncImage)
		mo.observe(node, { childList: true, subtree: true })
		return () => {
			mo.disconnect()
			clearManagedPoster()
			unwireImage()
		}
	})

	// The media host leaves the DOM with its Item; a ref callback gets no null call.
	onCleanup(() => {
		item?.registerMedia(null)
		item?.registerPlaceholder(null)
	})

	onSettled(() => {
		setElement(host)
	})

	const mediaContext: LightboxMediaContextValue = {
		get element() {
			return element()
		},
	}

	return (
		<LightboxMediaContext value={mediaContext}>
			<div
				id={props.id ?? autoId}
				{...{ [LightboxMediaDataAttributes.media]: '' }}
				{...others}
				ref={(node) => {
					host = node
					item?.registerMedia(node)
					item?.registerPlaceholder((on) => setPlaceholder(on))
					const r = props.ref
					if (typeof r === 'function') r(node)
				}}
				data-placeholder={placeholder() ? '' : undefined}
				data-width={hasFitBox() ? String(width()) : undefined}
				data-height={hasFitBox() ? String(height()) : undefined}
				style={{
					position: 'relative',
					'flex-shrink': 0,
					// Grid host for a single in-flow media child. Placeholder canvas stays absolute.
					display: 'grid',
					// So the z-index:-1 placeholder canvas stays in this box (not behind the page).
					isolation: 'isolate',
					...(hasFitBox() ? fitBoxStyle(width()!, height()!) : null),
					...props.style,
				}}
			>
				{props.children}
			</div>
		</LightboxMediaContext>
	)
}
