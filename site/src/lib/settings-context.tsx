import type { JSX } from '@solidjs/web'

import { getRequestEvent, isServer } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import {
	createContext,
	createEffect,
	createSignal,
	type Accessor,
} from 'solid-js'

import {
	parseSettings,
	settingsCookie,
	type Settings,
} from '../../gateway/src/settings'
import { page } from '../styles/page'
import { themeStyles } from './theme'

/**
 * The visitor's settings: the request's cookie on the server, `document.cookie`
 * in the browser (the same value, so hydration matches).
 */
export function readSettings(): Settings {
	return isServer
		? parseSettings(getRequestEvent()?.request.headers.get('cookie'))
		: parseSettings(document.cookie)
}

/** The <html> class for a set of settings: the theme bundles and the page base. */
export function htmlClass(settings: Settings): string {
	return (
		stylex.attrs(
			...themeStyles(settings),
			page.html,
			settings.mode === 'system' && page.system,
		).class ?? ''
	)
}

type SettingsState = {
	settings: Accessor<Settings>
	set: <K extends keyof Settings>(key: K, value: Settings[K]) => void
}

export const SettingsContext = createContext<SettingsState>()

/**
 * Holds the settings for the app. The Document renders the first <html> class
 * from the cookie; after a change this rewrites it and stores the cookie.
 */
export function SettingsProvider(props: { children: JSX.Element }) {
	const [settings, setSettings] = createSignal<Settings>(readSettings())
	createEffect(
		() => htmlClass(settings()),
		(className) => {
			document.documentElement.className = className
		},
	)
	const state: SettingsState = {
		settings,
		set: (key, value) => {
			const next = { ...settings(), [key]: value }
			document.cookie = settingsCookie(next)
			setSettings(next)
		},
	}
	return <SettingsContext value={state}>{props.children}</SettingsContext>
}
