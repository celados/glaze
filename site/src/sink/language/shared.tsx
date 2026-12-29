import type { JSX } from '@solidjs/web'

import { kbd } from '@celados/glaze/stylex/kbd'
import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { userLocale } from '@ui-sdk/core'
import { createSignal, onSettled } from 'solid-js'

const s = stylex.create({
	hint: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 4,
		margin: 0,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
})

/** One key cap. */
export function Kbd(props: { children: JSX.Element }) {
	return <kbd {...kbd()}>{props.children}</kbd>
}

/** The muted line under a tile's surface that names its keys. */
export function Hint(props: { children: JSX.Element; 'aria-live'?: 'polite' }) {
	return (
		<p aria-live={props['aria-live']} {...stylex.props(s.hint)}>
			{props.children}
		</p>
	)
}

const thisMinute = () => Math.floor(Date.now() / 60_000) * 60_000

/**
 * The current minute, or null until the page has hydrated: the server and the
 * first client render agree, then it ticks.
 */
export function createMinute() {
	const [now, setNow] = createSignal<number | null>(null)
	onSettled(() => {
		setNow(thisMinute())
		const id = setInterval(() => setNow(thisMinute()), 1000)
		return () => clearInterval(id)
	})
	return now
}

/** The visitor's locale, undefined until the page has hydrated. */
export function createUserLocale() {
	const [locale, setLocale] = createSignal<string | undefined>(undefined)
	onSettled(() => {
		setLocale(userLocale())
	})
	return locale
}

/** Whether a media query matches, false until the page has hydrated. */
export function createMedia(query: string) {
	const [matches, setMatches] = createSignal(false)
	onSettled(() => {
		const list = matchMedia(query)
		const update = () => setMatches(list.matches)
		update()
		list.addEventListener('change', update)
		return () => list.removeEventListener('change', update)
	})
	return matches
}

/** A zone's wall clock for `now`, with its UTC offset. */
export function clockIn(zone: string, now: number | null, locale?: string) {
	if (now === null) {
		return { time: '--:--', offset: '' }
	}
	const parts = new Intl.DateTimeFormat(locale, {
		timeZone: zone,
		hour: '2-digit',
		minute: '2-digit',
		timeZoneName: 'shortOffset',
	}).formatToParts(now)
	const time = parts
		.filter((part) => part.type !== 'timeZoneName')
		.map((part) => part.value)
		.join('')
		.trim()
	return {
		time,
		offset: parts.find((part) => part.type === 'timeZoneName')?.value ?? '',
	}
}
