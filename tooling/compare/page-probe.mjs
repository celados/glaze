// The in-page half of the engine. `install` is serialized into every page as
// an init script (`window.__cmp`), so it must stay self-contained: no imports,
// no closures over module scope. Everything it returns is plain JSON.

/* eslint-disable */
export function install() {
	if (window.__cmp) return
	const C = {}
	window.__cmp = C

	const round = (n) => Math.round(n)
	const rectOf = (el) => {
		const r = el.getBoundingClientRect()
		return {
			x: round(r.x),
			y: round(r.y),
			w: round(r.width),
			h: round(r.height),
		}
	}
	const visible = (el) => {
		if (!el || !el.isConnected) return false
		const r = el.getBoundingClientRect()
		if (r.width < 2 || r.height < 2) return false
		const cs = getComputedStyle(el)
		if (cs.visibility === 'hidden' || cs.display === 'none') return false
		if (el.closest('[hidden],[inert]') && !el.matches(':popover-open')) {
			const hidden = el.closest('[hidden]')
			if (hidden) return false
		}
		return true
	}
	const clean = (s) => (s || '').replace(/\s+/g, ' ').trim().slice(0, 60)
	const accName = (el) => {
		const label = el.getAttribute('aria-label')
		if (label) return clean(label)
		const by = el.getAttribute('aria-labelledby')
		if (by) {
			const text = by
				.split(/\s+/)
				.map((id) => document.getElementById(id)?.textContent ?? '')
				.join(' ')
			if (clean(text)) return clean(text)
		}
		return clean(
			el.textContent ||
				el.getAttribute('title') ||
				el.getAttribute('placeholder') ||
				el.value ||
				'',
		)
	}
	const describe = (el) => {
		if (!el) return ''
		const role = el.getAttribute('role')
		const cls =
			typeof el.className === 'string' ? el.className.split(/\s+/)[0] : ''
		return `${el.tagName.toLowerCase()}${role ? `[role=${role}]` : ''}${cls ? `.${cls}` : ''}`
	}

	// ---- popups -----------------------------------------------------------
	const POPUP_ROLES =
		'[role=dialog],[role=alertdialog],[role=menu],[role=listbox],[role=tooltip],[role=tree],[role=grid]'
	const popupCandidates = () => {
		const out = new Set(
			document.querySelectorAll(`${POPUP_ROLES},dialog,[popover]`),
		)
		for (const child of document.body.children) out.add(child)
		return [...out]
	}
	let baseline = new Set()
	/** Remember which popups are visible on the settled page. */
	C.baseline = () => {
		baseline = new Set(popupCandidates().filter(visible))
	}
	const ROLE_RANK = {
		dialog: 4,
		alertdialog: 4,
		menu: 4,
		listbox: 4,
		tooltip: 3,
		tree: 3,
		grid: 2,
	}
	/** The popup a trigger opened: aria-controls, then a new role element, then a new portal. */
	const findPopup = (trigger, pre) => {
		const controls = trigger?.getAttribute('aria-controls')
		if (controls) {
			const el = document.getElementById(controls)
			if (el && visible(el) && !pre.has(el) && !el.matches('[role=tabpanel]'))
				return el
		}
		const fresh = popupCandidates().filter(
			(el) => !pre.has(el) && visible(el) && !el.contains(trigger),
		)
		let best = null
		let bestRank = -1
		for (const el of fresh) {
			const role =
				el.getAttribute('role') ?? (el.tagName === 'DIALOG' ? 'dialog' : '')
			let rank = ROLE_RANK[role] ?? 0
			// A bare portal wrapper: prefer the role element inside it.
			if (!rank) {
				const inner = el.querySelector(POPUP_ROLES)
				if (inner && visible(inner)) {
					const innerRole = inner.getAttribute('role')
					if (!pre.has(inner) && (ROLE_RANK[innerRole] ?? 0) + 0.5 > bestRank) {
						best = inner
						bestRank = (ROLE_RANK[innerRole] ?? 0) + 0.5
					}
					continue
				}
				const r = el.getBoundingClientRect()
				if (r.width * r.height < 400) continue
				rank = 1
			}
			if (rank >= bestRank) {
				best = el
				bestRank = rank
			}
		}
		return best
	}

	const styleKey = (el) => {
		const cs = getComputedStyle(el)
		const r = el.getBoundingClientRect()
		return `${cs.opacity}|${cs.transform}|${cs.scale}|${cs.translate}|${cs.clipPath}|${round(r.x)},${round(r.y)},${round(r.width)},${round(r.height)}`
	}
	// A highlight drawn by a pseudo-element (a per-row pill) is invisible to the element's own style.
	const pseudo = (el, which) => {
		const ps = getComputedStyle(el, which)
		if (ps.content === 'none' || ps.content === 'normal') return ''
		return `${ps.backgroundColor}/${ps.opacity}/${ps.transform}/${ps.boxShadow};`
	}
	// The popup, its wrappers (positioner, backdrop host) that do not also hold
	// the trigger, and its first descendants.
	const related = (popup, trigger) => {
		const out = [popup]
		let up = popup.parentElement
		for (
			let i = 0;
			i < 3 && up && up !== document.body;
			i++, up = up.parentElement
		)
			if (!trigger || !up.contains(trigger)) out.push(up)
		const kids = popup.querySelectorAll('*')
		for (let i = 0; i < Math.min(3, kids.length); i++) out.push(kids[i])
		return out
	}
	const animKey = (a) => {
		const target = a.effect?.target
		const name =
			a.transitionProperty ??
			a.animationName ??
			(a.id ||
				a.effect
					?.getKeyframes?.()
					.flatMap((k) => Object.keys(k))
					.filter(
						(k) =>
							!['offset', 'easing', 'composite', 'computedOffset'].includes(k),
					)
					.join('+') ||
				'anim')
		return `${a.constructor.name}:${name}@${describe(target)}`
	}

	let session = null
	/** Start watching a window of motion; `mode` is open | close | region. */
	C.arm = ({ mode, id, durationMs }) => {
		const trigger =
			id === '@popup'
				? C._lastPopup
				: document.querySelector(`[data-cmp-id~="${id}"]`)
		const pre =
			mode === 'open' ? new Set(popupCandidates().filter(visible)) : null
		// Content that is already open (a story that starts open) is not what a click opens.
		const controlled = trigger?.getAttribute('aria-controls')
		const open = controlled && document.getElementById(controlled)
		if (pre && open && visible(open)) pre.add(open)
		const preAnims = new Set(document.getAnimations())
		const s = {
			mode,
			trigger,
			pre,
			preAnims,
			anims: new Map(),
			frames: 0,
			popup: mode === 'close' ? C._lastPopup : null,
			seen: new Map(),
			goneAtMs: null,
			start: performance.now(),
			region: null,
			regionEls: [],
			regionBase: [],
			regionValues: [],
		}
		if (mode === 'region') {
			s.region = trigger
			const list = trigger
				? [trigger, ...trigger.querySelectorAll('*')].slice(0, 250)
				: []
			// An indicator can be a sibling of the list (one absolutely placed layer).
			if (trigger?.parentElement && trigger.parentElement !== document.body)
				for (const sib of trigger.parentElement.children)
					if (sib !== trigger && list.length < 260)
						list.push(sib, ...[...sib.querySelectorAll('*')].slice(0, 5))
			s.regionEls = list
			s.regionBase = list.map((el) => regionKey(el))
			s.regionValues = list.map((el, i) => new Set([s.regionBase[i]]))
		}
		session = s
		const tick = () => {
			if (session !== s) return
			const t = performance.now() - s.start
			s.frames++
			for (const a of document.getAnimations()) {
				if (s.preAnims.has(a)) continue
				const key = animKey(a)
				if (!s.anims.has(key)) {
					const timing = a.effect?.getComputedTiming?.() ?? {}
					s.anims.set(key, {
						key,
						type: a.constructor.name,
						duration:
							typeof timing.duration === 'number'
								? round(timing.duration)
								: null,
						target: a.effect?.target ?? null,
					})
				}
			}
			if (s.mode === 'open' && !s.popup) s.popup = findPopup(s.trigger, s.pre)
			if (s.popup) {
				if (!s.popup.isConnected || !visible(s.popup)) {
					if (s.goneAtMs === null) s.goneAtMs = round(t)
				} else
					for (const el of related(s.popup, s.trigger)) {
						let set = s.seen.get(el)
						if (!set) s.seen.set(el, (set = new Set()))
						set.add(styleKey(el))
					}
			}
			if (s.mode === 'region')
				s.regionEls.forEach((el, i) => s.regionValues[i].add(regionKey(el)))
			if (t < durationMs) requestAnimationFrame(tick)
		}
		requestAnimationFrame(tick)
		return true
	}

	const regionKey = (el) => {
		if (!el.isConnected) return 'gone'
		const cs = getComputedStyle(el)
		const r = el.getBoundingClientRect()
		return `${cs.backgroundColor}|${cs.boxShadow}|${cs.opacity}|${cs.transform}|${cs.color}|${cs.outlineStyle === 'none' ? 'none' : cs.outlineStyle + cs.outlineColor}|${round(r.x)},${round(r.y)},${round(r.width)},${round(r.height)}|${pseudo(el, '::before')}${pseudo(el, '::after')}`
	}

	// The element a popup is positioned against: the trigger, or the nearest
	// ancestor (a field group around an icon button) whose edge it aligns with.
	const anchorOf = (popup, trigger) => {
		const p = popup.getBoundingClientRect()
		let el = trigger
		for (
			let i = 0;
			i < 4 && el && el !== document.body;
			i++, el = el.parentElement
		) {
			if (el.contains(popup)) break
			const a = el.getBoundingClientRect()
			const aligned =
				Math.abs(a.left - p.left) <= 2 ||
				Math.abs(a.right - p.right) <= 2 ||
				Math.abs(a.left + a.width / 2 - (p.left + p.width / 2)) <= 2
			const near =
				Math.max(
					0,
					p.top - a.bottom,
					a.top - p.bottom,
					p.left - a.right,
					a.left - p.right,
				) <= 24
			if (aligned && near) return el
		}
		return trigger
	}
	const placement = (popup, trigger) => {
		const p = popup.getBoundingClientRect()
		const t = anchorOf(popup, trigger).getBoundingClientRect()
		const vw = innerWidth
		const vh = innerHeight
		const role =
			popup.getAttribute('role') ?? (popup.tagName === 'DIALOG' ? 'dialog' : '')
		const modal =
			popup.getAttribute('aria-modal') === 'true' ||
			popup.matches('dialog:modal') ||
			// A viewport-centered or edge-docked dialog (sheet, drawer) is not anchored.
			((role === 'dialog' || role === 'alertdialog') &&
				((Math.abs(p.x + p.width / 2 - vw / 2) < 40 &&
					Math.abs(p.y + p.height / 2 - vh / 2) < 80) ||
					p.left <= 1 ||
					p.top <= 1 ||
					p.right >= vw - 1 ||
					p.bottom >= vh - 1))
		let side = 'overlap'
		if (p.top >= t.bottom - 6) side = 'bottom'
		else if (p.bottom <= t.top + 6) side = 'top'
		else if (p.left >= t.right - 6) side = 'right'
		else if (p.right <= t.left + 6) side = 'left'
		const gapX = Math.max(0, p.left - t.right, t.left - p.right)
		const gapY = Math.max(0, p.top - t.bottom, t.top - p.bottom)
		// The edges that place a popup: the gap on the side facing its anchor,
		// and the cross-axis edges (start, end, center) it may align to. A
		// popup growing away from its anchor moves none of them.
		const vertical = side === 'top' || side === 'bottom'
		const facing = {
			gap: round(
				side === 'bottom'
					? p.top - t.bottom
					: side === 'top'
						? t.top - p.bottom
						: side === 'right'
							? p.left - t.right
							: side === 'left'
								? t.left - p.right
								: 0,
			),
			align: vertical
				? {
						start: round(p.left - t.left),
						end: round(p.right - t.right),
						center: round(p.left + p.width / 2 - (t.left + t.width / 2)),
					}
				: {
						start: round(p.top - t.top),
						end: round(p.bottom - t.bottom),
						center: round(p.top + p.height / 2 - (t.top + t.height / 2)),
					},
		}
		return {
			facing,
			role,
			modal,
			side: modal ? 'modal' : side,
			gap: round(Math.hypot(gapX, gapY)),
			dx: round(p.x - t.x),
			dy: round(p.y - t.y),
			inViewport:
				p.left >= -2 && p.top >= -2 && p.right <= vw + 2 && p.bottom <= vh + 2,
			atOrigin: Math.abs(p.x) < 6 && Math.abs(p.y) < 6 && p.width < vw * 0.9,
			triggerVisible: t.width > 1 && t.height > 1 && t.bottom > 0 && t.top < vh,
		}
	}

	// Visually hidden text (sr-only): a 1px box, or clipped to nothing. It
	// overflows by design; neither it nor anything inside it is clipping.
	const hiddenVisually = (el) => {
		const r = el.getBoundingClientRect()
		if (r.width <= 1 || r.height <= 1) return true
		const cs = getComputedStyle(el)
		if (
			/rect\(\s*0(px)?[\s,]+0(px)?[\s,]+0(px)?[\s,]+0(px)?\s*\)/.test(cs.clip)
		)
			return true
		return /inset\(\s*50%/.test(cs.clipPath)
	}
	const srOnly = (el) => {
		for (let at = el; at && at !== document.body; at = at.parentElement)
			if (hiddenVisually(at)) return true
		return false
	}

	// Overflow of the popup, its descendants and the wrappers around it (a
	// positioner can be the scroller), excluding wrappers that hold the trigger.
	const clipping = (popup, trigger) => {
		let worst = 0
		const where = []
		const wrappers = related(popup, trigger).filter(
			(el) => el.contains(popup) && el !== popup,
		)
		for (const el of [
			...wrappers,
			popup,
			...[...popup.querySelectorAll('*')].slice(0, 400),
		]) {
			if (srOnly(el)) continue
			const cs = getComputedStyle(el)
			const dy = el.scrollHeight - el.clientHeight
			const dx = el.scrollWidth - el.clientWidth
			const clipsY = cs.overflowY !== 'visible' && dy > 2
			const clipsX = cs.overflowX !== 'visible' && dx > 2
			if (!clipsY && !clipsX) continue
			const amount = Math.max(clipsY ? dy : 0, clipsX ? dx : 0)
			if (amount > worst) worst = amount
			if (where.length < 4)
				where.push(
					`${describe(el)} ${clipsX ? `x+${dx}` : ''}${clipsY ? `y+${dy}` : ''}`,
				)
		}
		return { amount: worst, where }
	}

	// Motion of `popup` (in it, or on a wrapper that does not hold the trigger),
	// or, without a popup, everything new in the window.
	const motionSummary = (s, popup, within) => {
		const inScope = (t) =>
			within
				? !!t && within.contains(t)
				: !popup ||
					(t &&
						(popup.contains(t) ||
							(t.contains(popup) && !(s.trigger && t.contains(s.trigger)))))
		const anims = [...s.anims.values()]
			.filter((a) => inScope(a.target))
			.map(({ key, type, duration }) => ({ key, type, duration }))
		let sampled = 0
		for (const set of s.seen.values()) if (set.size > 2) sampled++
		return {
			anims: anims.slice(0, 12),
			animCount: anims.length,
			sampledChanging: sampled,
			frames: s.frames,
		}
	}

	/** Read the open window: which popup, where, clipped, how it moved. */
	C.readOpen = () => {
		const s = session
		if (!s) return null
		if (!s.popup || !visible(s.popup)) s.popup = findPopup(s.trigger, s.pre)
		const popup = s.popup
		C._lastPopup = popup
		if (!popup) return { found: false, motion: motionSummary(s, null) }
		popup.setAttribute('data-cmp-popup', '')
		return {
			found: true,
			// Inline content a trigger expands (an accordion panel), not a layer.
			disclosure:
				!popup.matches(`${POPUP_ROLES},dialog,[popover]`) &&
				popup.parentElement !== document.body,
			describe: describe(popup),
			rect: rectOf(popup),
			triggerRect: s.trigger ? rectOf(s.trigger) : null,
			...(s.trigger ? placement(popup, s.trigger) : {}),
			clip: clipping(popup, s.trigger),
			motion: motionSummary(s, popup),
		}
	}
	/** Read the close window: did the popup leave, and with motion? */
	C.readClose = () => {
		const s = session
		if (!s?.popup) return null
		const still = s.popup.isConnected && visible(s.popup)
		return {
			closed: !still,
			goneAtMs: s.goneAtMs,
			motion: motionSummary(s, s.popup),
		}
	}
	/** Read a region window (hover rows, tabs): what changed, and whether through frames. */
	C.readRegion = () => {
		const s = session
		if (!s?.region) return null
		const changed = []
		let animated = 0
		s.regionEls.forEach((el, i) => {
			const now = regionKey(el)
			if (now === s.regionBase[i]) return
			const base = s.regionBase[i].split('|')
			const fin = now.split('|')
			const fields = [
				'bg',
				'shadow',
				'opacity',
				'transform',
				'color',
				'outline',
				'rect',
				'pseudo',
			]
			const diff = fields.filter((_, k) => base[k] !== fin[k])
			// A color-only change on text is focus/selection noise; a highlight changes a surface.
			changed.push({
				el: describe(el),
				fields: diff,
				values: s.regionValues[i].size,
			})
			if (s.regionValues[i].size > 2) animated++
		})
		// A highlight mounted on hover (a per-row layer) is a change too.
		const known = new Set(s.regionEls)
		for (const el of s.region.querySelectorAll('*')) {
			if (known.has(el) || !visible(el)) continue
			const cs = getComputedStyle(el)
			if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.boxShadow !== 'none')
				changed.push({ el: describe(el), fields: ['added'], values: 1 })
		}
		const surface = changed.filter((c) =>
			c.fields.some(
				(f) =>
					f === 'added' ||
					f === 'pseudo' ||
					f === 'bg' ||
					f === 'shadow' ||
					f === 'opacity' ||
					f === 'transform' ||
					f === 'rect' ||
					f === 'outline',
			),
		)
		const motion = motionSummary(s, null, s.region.parentElement ?? s.region)
		return {
			highlight: surface.length > 0,
			// An element that moved or resized (a shared highlight sliding between rows).
			moved: changed.some(
				(c) => c.fields.includes('rect') || c.fields.includes('transform'),
			),
			changed: changed.slice(0, 8),
			changedCount: changed.length,
			animatedEls: animated,
			animated: animated > 0 || motion.animCount > 0,
			motion,
		}
	}
	/** Rows 2 and 3 of the open popup's list (options, menu items), for a hover check. */
	C.popupRows = () => {
		const popup = C._lastPopup
		if (!popup || !visible(popup)) return null
		const rows = [
			...popup.querySelectorAll(
				'[role=option],[role=menuitem],[role=menuitemradio],[role=menuitemcheckbox],[role=treeitem]',
			),
		].filter(
			(row) =>
				visible(row) && !row.matches('[aria-disabled=true],[data-disabled]'),
		)
		if (rows.length < 3) return null
		return {
			role: rows[0].getAttribute('role'),
			rows: [rectOf(rows[1]), rectOf(rows[2])],
		}
	}
	/**
	 * Horizontal page overflow: the document wider than the viewport, the widest
	 * element past its right edge (not inside a box that clips it), and fixed
	 * elements pushed off screen.
	 */
	C.overflow = (deviceWidth, deviceHeight) => {
		const width = document.documentElement.scrollWidth
		// The configured width: on a phone, the browser widens its layout
		// viewport (`innerWidth`) to fit a page that overflows.
		const vw = deviceWidth ?? innerWidth
		if (width <= vw + 1) return null
		const clipped = (el) => {
			for (
				let at = el.parentElement;
				at && at !== document.body;
				at = at.parentElement
			) {
				const cs = getComputedStyle(at)
				if (cs.overflowX !== 'visible') return true
				if (cs.position === 'fixed') return true
			}
			return false
		}
		let widest = null
		const all = document.body.querySelectorAll('*')
		for (let i = 0; i < Math.min(all.length, 4000); i++) {
			const el = all[i]
			const r = el.getBoundingClientRect()
			if (r.width < 1 || r.right <= vw + 1) continue
			if (getComputedStyle(el).position === 'fixed' || clipped(el)) continue
			// The outermost element past the edge names the cause; its children
			// only follow it.
			if (
				!widest ||
				r.right > widest.right + 1 ||
				(Math.abs(r.right - widest.right) <= 1 &&
					widest.el.contains(el) === false &&
					el.contains(widest.el))
			)
				widest = { el, right: r.right }
		}
		const fixedOff = [...document.body.querySelectorAll('*')]
			.filter((el) => getComputedStyle(el).position === 'fixed')
			.filter((el) => {
				const r = el.getBoundingClientRect()
				const vh = deviceHeight ?? innerHeight
				return (
					r.width > 1 &&
					(r.right > vw + 1 || r.left < -1 || r.bottom > vh + 1 || r.top < -1)
				)
			})
			.slice(0, 4)
			.map((el) => {
				const r = el.getBoundingClientRect()
				return `${describe(el)} "${accName(el).slice(0, 30)}" at ${round(r.left)},${round(r.top)}`
			})
		return {
			width,
			viewport: vw,
			widest: widest
				? `${describe(widest.el)} "${accName(widest.el).slice(0, 40)}" right=${round(widest.right)}`
				: null,
			fixedOffscreen: fixedOff,
		}
	}

	/**
	 * Items inside the open popup that open a popup themselves (a submenu, an
	 * item with `aria-haspopup="dialog"`): marked for one level of nesting.
	 */
	C.nestedTriggers = (cap) => {
		const popup = C._lastPopup
		if (!popup || !visible(popup)) return []
		C._parentPopup = popup
		const out = []
		const items = popup.querySelectorAll(
			'[aria-haspopup]:not([aria-haspopup="false"])',
		)
		for (const el of items) {
			if (out.length >= cap) break
			if (!visible(el) || el.matches(':disabled,[aria-disabled=true]')) continue
			const id = `n${out.length}`
			el.setAttribute('data-cmp-id', id)
			out.push({
				id,
				role: el.getAttribute('role') ?? el.tagName.toLowerCase(),
				name: accName(el),
				haspopup: el.getAttribute('aria-haspopup'),
			})
		}
		return out
	}
	C.parentOpen = () => !!C._parentPopup && visible(C._parentPopup)

	C.anyOpenPopup = () =>
		popupCandidates().some(
			(el) =>
				visible(el) &&
				!baseline.has(el) &&
				el.getBoundingClientRect().width * el.getBoundingClientRect().height >
					400,
		)

	// ---- discovery -------------------------------------------------------
	C.discover = (caps) => {
		for (const el of document.querySelectorAll('[data-cmp-id]'))
			el.removeAttribute('data-cmp-id')
		const out = []
		const take = (el, kind, extra = {}) => {
			const id = `${kind[0]}${out.length}`
			// One element can be two targets (a tab list is a hover list too).
			const ids = el.getAttribute('data-cmp-id')
			el.setAttribute('data-cmp-id', ids ? `${ids} ${id}` : id)
			out.push({
				id,
				kind,
				role: el.getAttribute('role') ?? el.tagName.toLowerCase(),
				name: accName(el),
				rect: rectOf(el),
				...extra,
			})
		}
		const usable = (el) =>
			visible(el) &&
			!el.matches(':disabled,[aria-disabled=true]') &&
			!(
				el.tagName === 'A' &&
				el.getAttribute('href') &&
				!el.getAttribute('href').startsWith('#')
			)

		let popups = 0
		const seen = new Set()
		const triggers = document.querySelectorAll(
			'[aria-haspopup]:not([aria-haspopup=false]),[aria-expanded],[role=combobox],[aria-controls]',
		)
		for (const el of triggers) {
			if (popups >= caps.popups) break
			if (!usable(el) || seen.has(el)) continue
			const role = el.getAttribute('role')
			if (
				role === 'tab' ||
				role === 'option' ||
				role === 'tabpanel' ||
				role === 'menuitem'
			)
				continue
			if (
				el.matches(
					'[aria-controls]:not([aria-haspopup],[aria-expanded],[role=combobox])',
				) &&
				!el.matches('button,[role=button]')
			)
				continue
			// One trigger per control: a combobox input and its own toggle button.
			const group = el.closest('[role=group],[data-scope],label') ?? el
			if (group !== el && [...seen].some((s) => group.contains(s))) continue
			seen.add(el)
			take(el, 'popup', {
				nav: !!el.closest('nav,[role=navigation],[role=menubar]'),
			})
			popups++
		}

		let lists = 0
		const listSel =
			'[role=listbox],[role=menu],[role=tablist],[role=radiogroup],[role=tree],[role=grid],ul,ol,nav,[role=group],[role=toolbar]'
		const rowSel =
			'[role=option],[role=menuitem],[role=menuitemradio],[role=menuitemcheckbox],[role=tab],[role=treeitem],[role=radio],[role=row],li,button,a'
		for (const list of document.querySelectorAll(listSel)) {
			if (lists >= caps.hoverLists) break
			if (!visible(list) || list.parentElement?.closest('[data-cmp-id]'))
				continue
			const rows = [...list.querySelectorAll(rowSel)].filter(
				(row) =>
					visible(row) &&
					row.closest(listSel) === list &&
					!row.matches(':disabled,[aria-disabled=true]'),
			)
			const candidates = rows.filter(
				(row) =>
					row.matches('[role]') || row.querySelector('button,a') === null,
			)
			// The list's own rows are its largest group of alike elements (a
			// pager's pages, not its steps): same tag, role and slot.
			// A wrapper row (an `<li>`) is judged by the control inside it.
			const control = (row) =>
				row.matches('button,a,[role=option],[role=tab],[role^=menuitem]')
					? row
					: (row.querySelector('button,a,[role]') ?? row)
			const kind = (row) => {
				const c = control(row)
				return `${c.tagName}|${c.getAttribute('role') ?? ''}|${c.getAttribute('data-slot') ?? ''}`
			}
			const groups = new Map()
			for (const row of candidates) {
				if (control(row).matches(':disabled,[aria-disabled=true]')) continue
				const key = kind(row)
				if (!groups.has(key)) groups.set(key, [])
				groups.get(key).push(row)
			}
			const largest =
				[...groups.values()].sort((x, y) => y.length - x.length)[0] ?? []
			const real =
				largest.length >= 3
					? largest
					: candidates.filter(
							(row) => !control(row).matches(':disabled,[aria-disabled=true]'),
						)
			if (real.length < 3) continue
			// Rows of one list share a size on one axis.
			const a = real[0].getBoundingClientRect()
			const b = real[1].getBoundingClientRect()
			if (Math.abs(a.width - b.width) > 4 && Math.abs(a.height - b.height) > 4)
				continue
			take(list, 'hover', {
				rows: [rectOf(real[1]), rectOf(real[2])],
				rowRole: real[0].getAttribute('role') ?? real[0].tagName.toLowerCase(),
			})
			lists++
		}

		let tablists = 0
		for (const list of document.querySelectorAll('[role=tablist]')) {
			if (tablists >= caps.tabs) break
			if (!visible(list)) continue
			const tabs = [...list.querySelectorAll('[role=tab]')].filter(
				(t) => visible(t) && !t.matches(':disabled,[aria-disabled=true]'),
			)
			if (tabs.length < 2) continue
			const selected = Math.max(
				0,
				tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'),
			)
			const next = tabs[(selected + 1) % tabs.length]
			take(list, 'tabs', { nextTab: rectOf(next), nextName: accName(next) })
			tablists++
		}
		C.baseline()
		return out
	}

	// ---- invariants -------------------------------------------------------
	C.invariants = () => {
		const refs = new Map()
		const REF = /var\(\s*(--[\w-]+)\s*\)/g
		const UNSET = /(--[\w-]+)\s*:\s*initial\b/g
		const unset = new Set()
		const walk = (rules) => {
			for (const rule of rules) {
				if (rule.cssRules && !rule.selectorText) {
					if (rule.media && !matchMedia(rule.media.mediaText).matches) continue
					walk(rule.cssRules)
					continue
				}
				if (!rule.selectorText || !rule.style) continue
				const text = rule.style.cssText
				// `--x: initial` unsets a variable on purpose (a theme that leaves a
				// scale unset so its roles fall back); a reference to it is by design.
				for (const m of text.matchAll(UNSET)) unset.add(m[1])
				if (!text.includes('var(')) continue
				for (const m of text.matchAll(REF)) {
					const key = m[1]
					let list = refs.get(key)
					if (!list) refs.set(key, (list = []))
					if (list.length < 6) list.push(rule.selectorText)
				}
				if (rule.cssRules?.length) walk(rule.cssRules)
			}
		}
		for (const sheet of document.styleSheets) {
			try {
				walk(sheet.cssRules)
			} catch {}
		}
		for (const el of document.querySelectorAll('[style*="var("]')) {
			for (const m of el.getAttribute('style').matchAll(REF)) {
				const list = refs.get(m[1]) ?? []
				refs.set(m[1], list)
				el.setAttribute('data-cmp-inline', '')
				if (list.length < 6) list.push('[data-cmp-inline]')
			}
		}
		const undefinedVars = []
		for (const [name, selectors] of refs) {
			if (unset.has(name)) continue
			let hit = null
			for (const selector of selectors) {
				let els = []
				try {
					els = document.querySelectorAll(selector)
				} catch {
					try {
						els = document.querySelectorAll(
							selector.replace(/::?[a-z-]+(\([^)]*\))?/g, '') || '*',
						)
					} catch {}
				}
				for (let i = 0; i < Math.min(els.length, 3); i++) {
					const el = els[i]
					if (!visible(el)) continue
					if (getComputedStyle(el).getPropertyValue(name).trim() === '') {
						hit = {
							name,
							selector: selector.slice(0, 80),
							element: describe(el),
						}
						break
					}
				}
				if (hit) break
			}
			if (hit) undefinedVars.push(hit)
		}
		const classnameAttrs = [...document.querySelectorAll('[classname]')]
			.slice(0, 5)
			.map(describe)
		return {
			undefinedVars: undefinedVars.slice(0, 20),
			classnameAttrs,
			classnameCount: document.querySelectorAll('[classname]').length,
		}
	}

	/** Wait for every finite animation running now (entrances) to finish. */
	C.settle = async (timeoutMs) => {
		const finite = document
			.getAnimations()
			.filter((a) => {
				const end = a.effect?.getComputedTiming?.().endTime
				return typeof end === 'number' && Number.isFinite(end)
			})
			.map((a) => a.finished.catch(() => {}))
		await Promise.race([
			Promise.all(finite),
			new Promise((r) => setTimeout(r, timeoutMs)),
		])
		await document.fonts?.ready
		await new Promise((r) =>
			requestAnimationFrame(() => requestAnimationFrame(r)),
		)
		return true
	}
}
