import { createSignal } from 'solid-js'

import { Button } from '../../../../src/components/button'
import {
	IconArrowRight,
	IconCheck,
	IconPlus,
	IconSettings,
} from '../../../../src/components/icons'

export const claim = '[data-slot="button"]'

declare global {
	interface Window {
		__buttonLinkRef?: HTMLAnchorElement | null
		__buttonLinkRefCalls?: number
		__buttonSettle?: () => void
	}
}

export function Fixture() {
	const [clicks, setClicks] = createSignal(0)
	const [linkClicks, setLinkClicks] = createSignal(0)
	const [disabledLinkClicks, setDisabledLinkClicks] = createSignal(0)
	const [loading, setLoading] = createSignal(false)
	const [swapped, setSwapped] = createSignal(false)

	const runAsync = () =>
		new Promise<void>((resolve) => {
			window.__buttonSettle = () => {
				resolve()
			}
		})

	return (
		<section data-testid="buttons">
			<Button
				label="Plain button"
				leadingIcon={swapped() ? IconCheck : IconPlus}
				trailingIcon={IconArrowRight}
				shortcut="mod+k"
				onClick={() => setClicks((n) => n + 1)}
			/>
			<output data-testid="button-clicks">{clicks()}</output>
			<Button
				variant="ghost"
				label="Swap icon"
				onClick={() => setSwapped((v) => !v)}
			/>
			<Button
				variant="secondary"
				size="compact"
				leadingIcon={IconSettings}
				label="Settings link"
				onClick={(event) => {
					event.preventDefault()
					setLinkClicks((n) => n + 1)
				}}
				render={(p) => (
					<a
						{...p}
						href="#settings"
						ref={(el: HTMLAnchorElement) => {
							if (typeof p.ref === 'function') p.ref(el)
							window.__buttonLinkRef = el
							window.__buttonLinkRefCalls =
								(window.__buttonLinkRefCalls ?? 0) + 1
						}}
					/>
				)}
			/>
			<output data-testid="link-clicks">{linkClicks()}</output>
			<Button
				variant="secondary"
				label="Disabled link"
				disabled
				onClick={() => setDisabledLinkClicks((n) => n + 1)}
				render={(p) => <a {...p} href="#disabled-link" />}
			/>
			<output data-testid="disabled-link-clicks">{disabledLinkClicks()}</output>
			<Button
				variant="secondary"
				label="Loading button"
				loading={loading()}
				onClick={runAsync}
			/>
			<Button
				variant="ghost"
				label="Toggle external loading"
				onClick={() => setLoading((v) => !v)}
			/>
			<Button label="Initially loading" loading />
			<Button label="Initially disabled" disabled />
		</section>
	)
}
