import { Title } from '@solidjs/meta'
import { isServer } from '@solidjs/web'
import { onSettled } from 'solid-js'

import { Router } from './router'

export default function App() {
	// The browser took over the server's page; the check waits for this.
	// Registered on both sides so owners match; only the browser writes.
	onSettled(() => {
		if (!isServer) document.documentElement.dataset.hydrated = ''
	})
	return (
		<Router>
			{(props) => (
				<>
					<Title>Glaze Start consumer</Title>
					{props.children}
				</>
			)}
		</Router>
	)
}
