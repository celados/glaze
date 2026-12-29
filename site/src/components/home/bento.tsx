import type { JSX } from '@solidjs/web'

import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import BadgeDot from '../../content/badge/examples/dot'
import BreadcrumbMenus from '../../content/breadcrumb/examples/collapsed'
import CheckboxGroupBasic from '../../content/checkbox/examples/group'
import ComboboxMultiple from '../../content/combobox/examples/multiple'
import DatePickerDate from '../../content/date-picker/examples/date'
import DialogBasic from '../../content/dialog/examples/basic'
import FieldIcons from '../../content/field/examples/icons'
import NumberInputScrub from '../../content/number-input/examples/scrub'
import { pageBySlug } from '../../content/pages'
import RadioBasic from '../../content/radio/examples/basic'
import SelectBasic from '../../content/select/examples/basic'
import TabsActiveLabel from '../../content/tabs/examples/active-label'
import ThinkingIndicatorBasic from '../../content/thinking-indicator/examples/basic'
import ToastBasic from '../../content/toast/examples/basic'
import TooltipBasic from '../../content/tooltip/examples/basic'
import { BentoCard } from './bento-card'
import {
	AccordionPreview,
	AreaChartPreview,
	AutocompletePreview,
	BannerPreview,
	ButtonPreview,
	CalendarPreview,
	CardPreview,
	CarouselPreview,
	ChatMessagePreview,
	ColorPickerPreview,
	CommandPreview,
	InputMessagePreview,
	KbdPreview,
	MenuPreview,
	NavMenuPreview,
	SegmentedControlPreview,
	SliderPreview,
	SwitchPreview,
	TablePreview,
	ThinkingStepsPreview,
	TocPreview,
	ToolbarPreview,
} from './previews'

// FF's column breakpoints (useGridCols): two columns from 768px of viewport,
// three from 1280px, where the rail and the panel come in.
const MD = '@media (min-width: 768px)'
const MD_ONLY = '@media (min-width: 768px) and (max-width: 1279.98px)'
const XL = '@media (min-width: 1280px)'

const s = stylex.create({
	grid: {
		display: 'grid',
		gap: 12,
		gridTemplateColumns: {
			default: 'minmax(0, 1fr)',
			[MD_ONLY]: 'repeat(2, minmax(0, 1fr))',
			[XL]: 'repeat(3, minmax(0, 1fr))',
		},
		// Rows are pinned from two columns on; a phone sizes each to its preview.
		gridAutoRows: { default: 'auto', [MD]: '300px' },
		gridAutoFlow: 'dense',
	},
	item: { display: 'flex', minWidth: 0 },
	large: {
		gridColumnEnd: { default: null, [MD]: 'span 2' },
		gridRowEnd: { default: null, [MD]: 'span 2' },
	},
	medium: { gridColumnEnd: { default: null, [MD]: 'span 2' } },
	// The band's wide card pinned to columns 2–3: dense flow backfills column 1.
	right: { gridColumnStart: { default: null, [XL]: 2 } },
	// An odd small count leaves a half row at two columns: the last fills it.
	wideAtMd: { gridColumnEnd: { default: null, [MD_ONLY]: 'span 2' } },
	// Tall previews spend less of the row on stage padding.
	stageTight: { paddingBlock: 24 },
	stageApp: { paddingInline: 16, paddingBlock: 32 },
	stageCard: { paddingBlock: 8 },
	stageNarrow: { paddingInline: 8 },
	stageCalendar: { paddingInline: 16, paddingBlock: 8 },
	// The page scrolls inside the tile, edge to edge, under its own fades.
	stageFlush: {
		paddingInline: 0,
		paddingBlock: 0,
		alignItems: 'stretch',
		alignContent: 'stretch',
	},
})

type Tile = {
	name: string
	/** The doc page; the name links to it once the page is registered. */
	slug: string
	size?: 'large' | 'medium'
	side?: 'right'
	stage?: stylex.StyleXStyles
	Preview: () => JSX.Element
}

/**
 * FF's band layout (app/components/bento-grid.tsx). At three columns each
 * 2-wide card pairs with smalls filling the third column: a large (2 rows)
 * takes two, a medium one. `side: 'right'` pins that band's wide card to
 * columns 2–3. No holes needs smalls = 2·larges + mediums = 2·6 + 9 = 21.
 * Adding a card or changing a size breaks that: rebalance first.
 *
 * FF cards Glaze has no component for take Glaze-only ones in the same slot:
 * AskUserQuestions → Area chart, InputCopy → SegmentedControl, InputGroup →
 * Field (its Icons example, FF's input-group page), DataTable → Table (large),
 * Table → Toast. FF's NumberField is Glaze's NumberInput.
 */
const tiles: Tile[] = [
	// band 1 · medium left
	{
		name: 'InputMessage',
		slug: 'input-message',
		size: 'medium',
		Preview: InputMessagePreview,
	},
	{
		name: 'ThinkingIndicator',
		slug: 'thinking-indicator',
		Preview: ThinkingIndicatorBasic,
	},
	// band 2 · large right
	{
		name: 'ColorPicker',
		slug: 'color-picker',
		size: 'large',
		side: 'right',
		stage: s.stageTight,
		Preview: ColorPickerPreview,
	},
	{ name: 'Switch', slug: 'switch', Preview: SwitchPreview },
	{ name: 'Combobox', slug: 'combobox', Preview: ComboboxMultiple },
	// band 3 · medium left
	{
		name: 'Card',
		slug: 'card',
		size: 'medium',
		stage: s.stageCard,
		Preview: CardPreview,
	},
	{ name: 'Select', slug: 'select', Preview: SelectBasic },
	// band 4 · large right
	{
		name: 'Command',
		slug: 'command',
		size: 'large',
		side: 'right',
		stage: s.stageApp,
		Preview: CommandPreview,
	},
	{ name: 'Tooltip', slug: 'tooltip', Preview: TooltipBasic },
	{ name: 'Badge', slug: 'badge', Preview: BadgeDot },
	// band 5 · large left
	{
		name: 'NavMenu',
		slug: 'nav-menu',
		size: 'large',
		stage: s.stageApp,
		Preview: NavMenuPreview,
	},
	{ name: 'Radio', slug: 'radio', Preview: RadioBasic },
	{ name: 'ChatMessage', slug: 'chat-message', Preview: ChatMessagePreview },
	// band 6 · large right
	{
		name: 'ThinkingSteps',
		slug: 'thinking-steps',
		size: 'large',
		side: 'right',
		Preview: ThinkingStepsPreview,
	},
	{ name: 'Tabs', slug: 'tabs', Preview: TabsActiveLabel },
	{ name: 'Checkbox', slug: 'checkbox', Preview: CheckboxGroupBasic },
	// band 7 · large left
	{
		name: 'Area chart',
		slug: 'area-chart',
		size: 'large',
		stage: s.stageTight,
		Preview: AreaChartPreview,
	},
	{ name: 'Slider', slug: 'slider', Preview: SliderPreview },
	{ name: 'Menu', slug: 'menu', Preview: MenuPreview },
	// band 8 · medium right
	{
		name: 'Banner',
		slug: 'banner',
		size: 'medium',
		side: 'right',
		Preview: BannerPreview,
	},
	{
		name: 'SegmentedControl',
		slug: 'segmented-control',
		Preview: SegmentedControlPreview,
	},
	// band 9 · medium left
	{
		name: 'Accordion',
		slug: 'accordion',
		size: 'medium',
		stage: s.stageTight,
		Preview: AccordionPreview,
	},
	{ name: 'Field', slug: 'field', stage: s.stageTight, Preview: FieldIcons },
	// band 10 · medium right
	{
		name: 'Carousel',
		slug: 'carousel',
		size: 'medium',
		side: 'right',
		stage: s.stageTight,
		Preview: CarouselPreview,
	},
	{ name: 'Button', slug: 'button', Preview: ButtonPreview },
	// band 11 · medium left
	{
		name: 'Toc',
		slug: 'toc',
		size: 'medium',
		stage: s.stageFlush,
		Preview: TocPreview,
	},
	{
		name: 'Breadcrumb',
		slug: 'breadcrumb',
		stage: s.stageNarrow,
		Preview: BreadcrumbMenus,
	},
	// band 12 · large right
	{
		name: 'Table',
		slug: 'table',
		size: 'large',
		side: 'right',
		stage: s.stageTight,
		Preview: TablePreview,
	},
	{ name: 'Toast', slug: 'toast', Preview: ToastBasic },
	{ name: 'Dialog', slug: 'dialog', Preview: DialogBasic },
	// band 13 · medium left
	{
		name: 'Calendar',
		slug: 'calendar',
		size: 'medium',
		stage: s.stageCalendar,
		Preview: CalendarPreview,
	},
	{ name: 'DatePicker', slug: 'date-picker', Preview: DatePickerDate },
	// band 14 · medium right
	{
		name: 'Toolbar',
		slug: 'toolbar',
		size: 'medium',
		side: 'right',
		Preview: ToolbarPreview,
	},
	{ name: 'NumberInput', slug: 'number-input', Preview: NumberInputScrub },
	// band 15 · medium left
	{ name: 'Kbd', slug: 'kbd', size: 'medium', Preview: KbdPreview },
	{ name: 'Autocomplete', slug: 'autocomplete', Preview: AutocompletePreview },
]

const smalls = tiles.filter((tile) => !tile.size)
const wideAtMd = smalls.length % 2 === 1 ? smalls.at(-1) : undefined

/**
 * The home bento: every tile a live component, its name linking to its page.
 * Each tile is a `.reveal-scroll` section of the page's reveal preset.
 */
export function BentoGrid() {
	return (
		<div>
			<div {...stylex.props(s.grid)}>
				<For each={tiles}>
					{(tile) => {
						const sx = stylex.props(
							s.item,
							tile.size === 'large' && s.large,
							tile.size === 'medium' && s.medium,
							tile.side === 'right' && s.right,
							tile === wideAtMd && s.wideAtMd,
						)
						return (
							<div {...sx} class={[sx.class, 'reveal-scroll']}>
								<BentoCard
									name={tile.name}
									href={pageBySlug.get(tile.slug)?.href}
									stage={tile.stage}
								>
									<tile.Preview />
								</BentoCard>
							</div>
						)
					}}
				</For>
			</div>
		</div>
	)
}
