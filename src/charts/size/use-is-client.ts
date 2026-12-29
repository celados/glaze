// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/size/use-is-client.ts at 9bdabac.
import { createSignal, onSettled } from 'solid-js'

/** False during SSR and hydration, true once the component has mounted on the client. */
export const useIsClient = (): (() => boolean) => {
	const [client, setClient] = createSignal(false)
	onSettled(() => {
		setClient(true)
	})
	return client
}
