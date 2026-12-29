import type { Meta } from 'storybook-solidjs-vite'

import type { BannerDocsArgs } from '../../verification/fluid/docs-data/banner'

import {
	BannerActionsExample,
	BannerCustomIconExample,
	BannerFixedExample,
	BannerPlayground,
	bannerPlaygroundArgs,
	bannerPlaygroundArgTypes,
	BannerStatusesExample,
} from './banner-docs'
import { fluidStory } from './fluid-story'
import { reviewStory } from './review-stage'

// One story per section of FF's Banner docs page (reference cases
// `docs-banner[-<section>]`); the Playground's configuration is the Controls
// panel. The remaining states are scenarios of the `fluid-banner` case of the
// fluid fixture (stories/previews/fluid-fixture*.tsx).
const meta = { title: 'Fluid/Banner' } satisfies Meta

export default meta

export const Playground = reviewStory<BannerDocsArgs>(
	(args) => <BannerPlayground {...args} />,
	{
		case: 'docs-banner',
		args: bannerPlaygroundArgs,
		argTypes: bannerPlaygroundArgTypes,
	},
)
export const Statuses = reviewStory(() => <BannerStatusesExample />, {
	case: 'docs-banner-statuses',
})
export const Actions = reviewStory(() => <BannerActionsExample />, {
	case: 'docs-banner-actions',
})
export const Fixed = reviewStory(() => <BannerFixedExample />, {
	case: 'docs-banner-fixed',
})
export const CustomIcon = reviewStory(() => <BannerCustomIconExample />, {
	case: 'docs-banner-custom-icon',
})
export const Fixture = fluidStory('fluid-banner', 'default')
export const Detail = fluidStory('fluid-banner', 'detail')
export const FixedFixture = fluidStory('fluid-banner', 'fixed')
export const Motion = fluidStory('fluid-banner', 'motion')
export const FixedMotion = fluidStory('fluid-banner', 'fixed-motion')
