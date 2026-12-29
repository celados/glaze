import { isServer } from '@solidjs/web'
import { onSettled } from 'solid-js'

import { Shell } from './components/shell'
import { SettingsProvider } from './lib/settings-context'
import { Router } from './router'

export default function App() {
	// The browser took over the server's page: checks wait for this. Registered
	// on both sides so owners match; only the browser writes.
	onSettled(() => {
		if (!isServer) document.documentElement.dataset.hydrated = ''
	})
	return (
		<SettingsProvider>
			<Router>{(props) => <Shell>{props.children}</Shell>}</Router>
		</SettingsProvider>
	)
}
