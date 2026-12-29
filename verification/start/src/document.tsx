import { HydrationScript } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { type ParentProps } from 'solid-js'

import { shell } from './shell.styles'
import { siteTheme } from './theme'

import '@celados/glaze/reset.css'

export default function Document(props: ParentProps) {
	return (
		<html lang="en" {...stylex.attrs(shell.root)}>
			<head>
				<Head />
			</head>
			{/* Theme on <body> so library portals inherit it. */}
			<body {...stylex.attrs(...siteTheme, shell.body)}>{props.children}</body>
		</html>
	)
}

function Head() {
	return (
		<>
			<meta charset="utf-8" />
			<meta name="viewport" content="width=device-width, initial-scale=1" />
			{/* No /favicon.ico request: every failed request fails the check. */}
			<link rel="icon" href="data:," />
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
