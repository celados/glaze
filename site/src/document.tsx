import { HydrationScript } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { type ParentProps } from 'solid-js'

import { htmlClass, readSettings } from './lib/settings-context'
import { page } from './styles/page'

import '@celados/glaze/reset.css'
import '@celados/glaze/markdown.css'
import '@celados/glaze/chart.css'
import './styles/base.css'
import './styles/fonts.css'
import './styles/code.css'
import './styles/prose.css'

export default function Document(props: ParentProps) {
	// The visitor's theme from the cookie, in the first byte. On <html> so
	// portaled popups inherit it; SettingsProvider rewrites it after a change.
	return (
		<html lang="en" class={htmlClass(readSettings())}>
			<head>
				<Head />
			</head>
			<body {...stylex.attrs(page.body)}>{props.children}</body>
		</html>
	)
}

function Head() {
	return (
		<>
			<meta charset="utf-8" />
			<meta name="viewport" content="width=device-width, initial-scale=1" />
			<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
			{import.meta.env.DEV && (
				<>
					<link rel="stylesheet" href="/virtual:stylex.css" />
					<script type="module" src="/@id/virtual:stylex:runtime" />
				</>
			)}
			<HydrationScript />
		</>
	)
}
