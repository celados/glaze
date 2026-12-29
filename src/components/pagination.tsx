import { dynamic } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/pagination'
import { createContext, omit, useContext, type ComponentProps } from 'solid-js'

import type { IconComponent } from '../primitives/icon'
import type { StyleArg } from '../stylex/compose'
import type { PaginationStyleOptions } from '../stylex/pagination'

import { attachFluidHover } from '../motion/fluid/fluid-hover'
import { withStyleX } from '../stylex/compose'
import { paginationStyle } from '../stylex/pagination'
import {
	IconArrowLeftToLine,
	IconArrowRightToLine,
	IconChevronLeft,
	IconChevronRight,
	IconMoreHorizontal,
} from './icons'
import { motion } from './motion'

// Pagination in Fluid Functionalism's language on UI SDK's Pagination
// (docs/ui-sdk-migration/components/pagination.md). UI SDK owns the page, the
// range (siblings, boundaries, ellipses), the steps and their ends, links
// through `getHref` or `render`, and the `nav` / list / `aria-current`
// semantics. Glaze adds the look: square page cells on the control height
// with the current, hover and focus states, ghost icon Buttons for the steps,
// and the ellipsis glyph. Built from public layers only:
// `primitives/pagination` and `stylex/pagination`.

// Through `@ui-sdk/solid` only: a direct `@ui-sdk/core/*` import is a second
// dependency entry, which Vite's dev optimizer bundles with its own copy of
// UI SDK's kernel, apart from the one `@ui-sdk/solid` runs on (two stores:
// "Cannot read properties of undefined (reading 'skipping')" on hydration).
export {
	createPaginationController,
	paginationRange,
	type PaginationChangeOptions,
	type PaginationController,
	type PaginationLinkState,
	type PaginationPageChangeReason,
	type PaginationRangeItem,
	type PaginationRangeOptions,
	type PaginationState,
	type PaginationStepState,
} from '@ui-sdk/solid/pagination'

type PaginationLook = {
	options: () => PaginationStyleOptions
}
const PaginationLookContext = createContext<PaginationLook>({
	options: () => ({}),
})

type PaginationOwn = {
	/** Pins the pager to one density step; omitted, it follows the size theme. */
	size?: PaginationStyleOptions['size']
	/** StyleX overrides for the root, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `Pagination` props verbatim (docs: `@ui-sdk/solid`
 * `components/pagination.md`): `page` / `defaultPage` / `onPageChange(page,
 * details)`, `pageCount` or `total` and `pageSize`, `siblings`, `boundaries`,
 * `getHref` (the pages and steps become links), `disabled` (every page and
 * step does what a step at its end does; Glaze dims the pager to 50% and takes
 * pointer input away, FF Button's convention), `controller`
 * (`createPaginationController()`), `render`, and the `<nav>`'s attributes and
 * handlers. Glaze adds its look.
 *
 * Accessible names (the old `translations` option is gone): each part takes its
 * own `aria-label` or `aria-labelledby`, so an app localises the names where it
 * renders the parts. The defaults: the landmark "Pagination", a page its number
 * ("1", "2", …; the current one also `aria-current="page"`), a glyph-only step
 * "Previous page", "Next page", "First page" or "Last page" (a step with a text
 * `label` is named by it). The compact pager's caption is the app's text
 * (`PaginationPageText`).
 */
export type PaginationProps = Omit<
	ComponentProps<typeof Sdk.Pagination>,
	keyof PaginationOwn
> &
	PaginationOwn

/**
 * The pager: a navigation landmark around a `PaginationList` of pages and
 * steps. Compose it as UI SDK's docs do: the list's children are a function of
 * its state, whose `items` are the pages to show (a number for a
 * `PaginationLink`, a string for a `PaginationEllipsis`).
 */
export function Pagination(props: PaginationProps) {
	const rest = omit(props, 'size', 'styles', 'class', 'style')
	const options = (): PaginationStyleOptions => ({
		size: props.size,
		disabled: props.disabled === true,
	})
	const look: PaginationLook = { options }
	const root = () => paginationStyle(options()).root(props.styles)
	return (
		<PaginationLookContext value={look}>
			<Sdk.Pagination
				{...rest}
				aria-label={
					props['aria-label'] ??
					(props['aria-labelledby'] ? undefined : 'Pagination')
				}
				{...withStyleX(root, props)}
			/>
		</PaginationLookContext>
	)
}

type PaginationListOwn = {
	/** StyleX overrides for the list, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `PaginationList` props verbatim: the `<ul>` of entries. Its
 * `children` are the entries, or a function of the pagination's state (`page`,
 * `pageCount`, `items`).
 */
export type PaginationListProps = Omit<
	ComponentProps<typeof Sdk.PaginationList>,
	keyof PaginationListOwn
> &
	PaginationListOwn

/** The entries in one row, without bullets. */
export function PaginationList(props: PaginationListProps) {
	const rest = omit(props, 'styles', 'class', 'style')
	const p = paginationStyle()
	return (
		<Sdk.PaginationList
			{...rest}
			{...withStyleX(() => p.list(props.styles), props)}
			ref={[
				rest.ref,
				// Hover and keyboard focus: one surface sliding between the pages.
				motion((element: HTMLElement) =>
					attachFluidHover(element, {
						rows: '[data-slot="pagination-link"]',
						axis: 'x',
						highlight: p.highlight(),
					}),
				),
			]}
		/>
	)
}

type PaginationItemOwn = {
	/** StyleX overrides for the item, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `PaginationItem` props verbatim: the `<li>` around one page, step or
 * ellipsis (its `children`).
 */
export type PaginationItemProps = Omit<
	ComponentProps<typeof Sdk.PaginationItem>,
	keyof PaginationItemOwn
> &
	PaginationItemOwn

/** One entry, as large as the part it holds. */
export function PaginationItem(props: PaginationItemProps) {
	return (
		<Sdk.PaginationItem
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => paginationStyle().item(props.styles), props)}
		/>
	)
}

type PaginationLinkOwn = {
	/** StyleX overrides for the cell, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `PaginationLink` props verbatim (`page`, `render` for a router link,
 * and the `<button>`'s or, with `getHref`, the `<a>`'s attributes and
 * handlers). Named by its number unless `aria-label` names it (a localised
 * "Page 3"; was Ark's `translations.itemLabel`). `children` is withheld: the
 * cell's structure is Glaze's (the page number over its semibold copy);
 * free-form content uses `@ui-sdk/solid/pagination` directly.
 */
export type PaginationLinkProps = Omit<
	ComponentProps<typeof Sdk.PaginationLink>,
	keyof PaginationLinkOwn | 'children'
> &
	PaginationLinkOwn

/**
 * A page: its number in a square cell that does not widen when it becomes
 * current. The current page has `aria-current="page"`.
 */
export function PaginationLink(props: PaginationLinkProps) {
	const rest = omit(props, 'styles', 'class', 'style')
	return (
		<Sdk.PaginationLink
			{...rest}
			{...withStyleX(() => paginationStyle().link(props.styles), props)}
		>
			<span
				aria-hidden="true"
				data-label={String(props.page)}
				{...paginationStyle().linkReserve()}
			/>
			<span {...paginationStyle().linkText()}>{props.page}</span>
		</Sdk.PaginationLink>
	)
}

type PaginationEllipsisOwn = {
	/** StyleX overrides for the cell, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `PaginationEllipsis` props verbatim (`render`, the `<span>`'s
 * attributes). `children` is withheld: Glaze draws the dots glyph.
 */
export type PaginationEllipsisProps = Omit<
	ComponentProps<typeof Sdk.PaginationEllipsis>,
	keyof PaginationEllipsisOwn | 'children'
> &
	PaginationEllipsisOwn

/** A gap in the range, hidden from screen readers and out of the tab order. */
export function PaginationEllipsis(props: PaginationEllipsisProps) {
	return (
		<Sdk.PaginationEllipsis
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => paginationStyle().ellipsis(props.styles), props)}
		>
			<IconMoreHorizontal size={16} strokeWidth={1.5} />
		</Sdk.PaginationEllipsis>
	)
}

type StepOwn = {
	/**
	 * A text label beside the glyph ("Previous"); it names the step. Omitted, the
	 * step is a glyph-only button named "Previous page" (or "Next page", "First
	 * page", "Last page") unless `aria-label` or `aria-labelledby` names it: the
	 * way to localise it (was Ark's `translations.prevTriggerLabel` and
	 * siblings).
	 */
	label?: string
	/** The glyph; each step has a default, mirrored right to left. */
	icon?: IconComponent
}

type StepProps = Omit<
	ComponentProps<typeof Sdk.PaginationPrevious>,
	keyof StepOwn | 'children'
> &
	StepOwn

/** The look every step shares: a ghost Button with its glyph on one side. */
function Step(look: {
	host: typeof Sdk.PaginationPrevious
	glyph: IconComponent
	name: string
	side: 'before' | 'after'
	props: StepProps
}) {
	const pager = useContext(PaginationLookContext)
	const props = look.props
	const rest = omit(props, 'label', 'icon', 'class', 'style')
	const Host = look.host
	const Icon = dynamic(() => props.icon ?? look.glyph)
	const iconOnly = () => props.label === undefined
	const before = () => look.side === 'before'
	const p = () =>
		paginationStyle({ ...pager.options(), stepLabel: !iconOnly() })
	const glyph = () => <Icon strokeWidth={1.5} {...p().stepGlyph()} />
	return (
		<Host
			{...rest}
			aria-label={
				props['aria-label'] ??
				(iconOnly() && !props['aria-labelledby'] ? look.name : undefined)
			}
			{...withStyleX(
				() => (before() ? p().stepBefore() : p().stepAfter()),
				props,
			)}
		>
			{before() && glyph()}
			{props.label}
			{!before() && glyph()}
		</Host>
	)
}

/**
 * UI SDK's `PaginationPrevious` props verbatim (`render` for a router link, the
 * `<button>`'s or `<a>`'s attributes and handlers). Glaze adds `label` and
 * `icon`; `children` is withheld: the step's structure is Glaze's (a ghost
 * Button), free-form content uses `@ui-sdk/solid/pagination` directly.
 */
export type PaginationPreviousProps = StepProps
/** As `PaginationPreviousProps`, for Next. */
export type PaginationNextProps = Omit<
	ComponentProps<typeof Sdk.PaginationNext>,
	keyof StepOwn | 'children'
> &
	StepOwn
/** As `PaginationPreviousProps`, for First. */
export type PaginationFirstProps = Omit<
	ComponentProps<typeof Sdk.PaginationFirst>,
	keyof StepOwn | 'children'
> &
	StepOwn
/** As `PaginationPreviousProps`, for Last. */
export type PaginationLastProps = Omit<
	ComponentProps<typeof Sdk.PaginationLast>,
	keyof StepOwn | 'children'
> &
	StepOwn

/**
 * The previous page: a ghost Button with a leading chevron. On the first page
 * it says it is disabled and stays focusable.
 */
export function PaginationPrevious(props: PaginationPreviousProps) {
	return (
		<Step
			host={Sdk.PaginationPrevious}
			glyph={IconChevronLeft}
			name="Previous page"
			side="before"
			props={props}
		/>
	)
}

/**
 * The next page: a ghost Button with a trailing chevron. On the last page it
 * says it is disabled and stays focusable.
 */
export function PaginationNext(props: PaginationNextProps) {
	return (
		<Step
			host={Sdk.PaginationNext}
			glyph={IconChevronRight}
			name="Next page"
			side="after"
			props={props}
		/>
	)
}

/** The first page: a ghost Button with a to-start arrow. */
export function PaginationFirst(props: PaginationFirstProps) {
	return (
		<Step
			host={Sdk.PaginationFirst}
			glyph={IconArrowLeftToLine}
			name="First page"
			side="before"
			props={props}
		/>
	)
}

/** The last page: a ghost Button with a to-end arrow. */
export function PaginationLast(props: PaginationLastProps) {
	return (
		<Step
			host={Sdk.PaginationLast}
			glyph={IconArrowRightToLine}
			name="Last page"
			side="after"
			props={props}
		/>
	)
}

type PaginationPageTextOwn = {
	/** StyleX overrides for the text, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `PaginationItem` props verbatim: the `<li>` whose `children` are the
 * app's text. A region the app fills, read from the list's state: `{(state) =>
 * <PaginationPageText>Page {state.page} of
 * {state.pageCount}</PaginationPageText>}`.
 */
export type PaginationPageTextProps = Omit<
	ComponentProps<typeof Sdk.PaginationItem>,
	keyof PaginationPageTextOwn
> &
	PaginationPageTextOwn

/**
 * The page as text, for a compact pager (Previous, "Page 2 of 10", Next): a
 * muted caption entry. Not a live region: the app announces page changes where
 * it updates the content.
 */
export function PaginationPageText(props: PaginationPageTextProps) {
	return (
		<Sdk.PaginationItem
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => paginationStyle().text(props.styles), props)}
		/>
	)
}
