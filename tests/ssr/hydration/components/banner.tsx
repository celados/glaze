import { createSignal } from 'solid-js'

import type { SizeName } from '../../../../src/styles/theme-names'

import {
	Banner,
	BannerAction,
	BannerActions,
	BannerDescription,
	BannerTitle,
	type BannerContrast,
	type BannerStatus,
} from '../../../../src/components/banner'
import { IconSparkles } from '../../../../src/components/icons'

export const claim = '[data-testid="banners"] [role]'

export function Fixture() {
	const [high, setHigh] = createSignal(false)
	const contrast = (): BannerContrast => 'high'
	const status = (): BannerStatus => 'warning'
	const size = (): SizeName => 'compact'
	return (
		<section data-testid="banners">
			<Banner
				data-testid="banner-conditional"
				status={high() ? status() : 'info'}
				contrast={high() ? contrast() : 'low'}
				size={high() ? size() : undefined}
				dismissible
			>
				<BannerTitle>Scheduled maintenance</BannerTitle>
				<BannerDescription>Expect brief read-only windows.</BannerDescription>
				<BannerActions>
					<BannerAction variant="primary">Details</BannerAction>
					<BannerAction href="#status">Status page</BannerAction>
				</BannerActions>
			</Banner>
			<Banner variant="fixed" status="error" icon={IconSparkles}>
				<BannerTitle>Connection lost</BannerTitle>
			</Banner>
			<button type="button" onClick={() => setHigh(true)}>
				Elevate banner
			</button>
		</section>
	)
}
