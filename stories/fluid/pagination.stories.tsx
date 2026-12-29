import type { Meta } from 'storybook-solidjs-vite'

import {
	CompactPager,
	Pager,
	PaginationControlled,
	PaginationLinks,
	PaginationLocalized,
	PaginationNativeProps,
	PaginationRtl,
	PaginationTable,
} from './pagination-cases'
import { PaginationComposed } from './pagination-composed'
import { reviewStory } from './review-stage'

// FF has no pagination. The page cells are its subtle tabs (the current page
// on the `active` tint, a hover tint, one keyboard ring) and the steps its
// ghost icon Button. Built on UI SDK's Pagination
// (docs/ui-sdk-migration/components/pagination.md).
const meta = { title: 'Fluid/Pagination' } satisfies Meta

export default meta

/** Ten pages around page 4: Previous, the range with its gap, Next. */
export const Default = reviewStory(
	() => <Pager total={100} pageSize={10} defaultPage={4} />,
	{ case: 'fluid-pagination' },
)

/** On the first page: First and Previous say they are disabled at the end. */
export const Boundaries = reviewStory(
	() => <Pager total={100} pageSize={10} defaultPage={1} steps="all" />,
	{ case: 'fluid-pagination', mode: 'boundaries' },
)

/** Text labels beside the chevrons. */
export const Labels = reviewStory(
	() => <Pager total={50} pageSize={10} defaultPage={2} labels />,
	{ case: 'fluid-pagination', mode: 'labels' },
)

/** A compact pager: the page as text between the chevrons. */
export const Compact = reviewStory(() => <CompactPager />, {
	case: 'fluid-pagination',
	mode: 'compact',
})

/**
 * The whole pager disabled (UI SDK's `disabled`): 50%, no pointer input, every
 * page and step `aria-disabled` and inert to presses.
 */
export const Disabled = reviewStory(
	() => <Pager total={100} pageSize={10} defaultPage={4} disabled />,
	{ case: 'fluid-pagination', mode: 'disabled' },
)

/** Controlled pagination over a table slice, with the page size and results. */
export const WithTable = reviewStory(() => <PaginationTable />, {
	case: 'fluid-pagination',
	mode: 'table',
})

/** Paging from anywhere: a controller (was `Pagination.RootProvider`). */
export const Controller = reviewStory(() => <PaginationControlled />, {
	case: 'pagination-controller',
})

/** Pages as links: `getHref`, the route controls the page. */
export const Links = reviewStory(() => <PaginationLinks />, {
	case: 'pagination-links',
})

/** Pages as a router's links, through `render`. */
export const LinksRouter = reviewStory(() => <PaginationLinks router />, {
	case: 'pagination-links-router',
	name: 'Links: Router link',
})

/**
 * A disabled pager of router links: no click, modified click or middle click
 * pages or navigates.
 */
export const LinksRouterDisabled = reviewStory(
	() => <PaginationLinks router disabled />,
	{
		case: 'pagination-links-router-disabled',
		name: 'Links: Router link, disabled',
	},
)

/** Every accessible name localised: `aria-label` on each part. */
export const Localized = reviewStory(() => <PaginationLocalized />, {
	case: 'pagination-localized',
})

/** Right to left, with First and Last. */
export const Rtl = reviewStory(() => <PaginationRtl />, {
	case: 'pagination-rtl',
})

/** Native attributes and handlers on the parts. */
export const NativeProps = reviewStory(() => <PaginationNativeProps />, {
	case: 'pagination-native-props',
})

/** `size="compact"`: the pager pinned to the compact density step. */
export const CompactSize = reviewStory(
	() => <Pager total={100} pageSize={10} defaultPage={4} size="compact" />,
	{ case: 'pagination-compact-size', name: 'Size: compact' },
)
/**
 * Composed from the layers: a pager from `primitives/pagination` and
 * `stylex/pagination` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <PaginationComposed />, {
	case: 'pagination-composed',
	name: 'Composed from the layers',
})
