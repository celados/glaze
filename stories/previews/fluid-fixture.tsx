import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled, Show, untrack } from 'solid-js'

import type { FormsCase } from '../../verification/fluid/fixture-data-forms'

import {
	Accordion,
	AccordionHeader,
	AccordionItem,
	AccordionPanel,
	AccordionTrigger,
} from '../../src/components/accordion'
import { CheckboxGroup, CheckboxItem } from '../../src/components/checkbox'
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectGroupLabel,
	SelectItem,
	SelectSeparator,
	SelectTrigger,
	type ListData,
} from '../../src/components/select'
import { Slider } from '../../src/components/slider'
import { Switch } from '../../src/components/switch'
import { Tabs, TabsList, TabsPanel, TabsTab } from '../../src/components/tabs'
import {
	shapeThemes,
	sizeThemes,
	type ShapeName,
	type SizeName,
} from '../../src/styles/theme-names'
import { themes } from '../../src/styles/themes.stylex'
import { button, buttonStyle } from '../../src/stylex/button'
import {
	buttonRows,
	accordionInitial,
	accordionItems,
	selectError,
	selectGroups,
	selectInitial,
	selectPlaceholder,
	sliderFormats,
	sliderRows,
	checkboxInitial,
	listItems,
	switchRows,
	tabItems,
} from '../../verification/fluid/fixture-data'
import {
	contentCases,
	type ContentCase,
} from '../../verification/fluid/fixture-data-content'
import { fluidFixtureStyles as s } from '../../verification/fluid/fixture.stylex'
import { DemoColumn } from './demo-column'
import { fluidCasesB2, type FluidCaseB2 } from './fluid-fixture-b2'
import { ContentCaseView } from './fluid-fixture-content'
import { fluidCasesForms } from './fluid-fixture-forms'
import { fixtureIcon } from './fluid-fixture-icons'
import {
	fluidCasesOverlays,
	type FluidCaseOverlays,
} from './fluid-fixture-overlays'

export type FluidCase =
	| 'fluid-button'
	| 'fluid-switch'
	| 'fluid-select'
	| 'fluid-accordion'
	| 'fluid-slider'
	| 'fluid-checkbox-group'
	| 'fluid-tabs'
	| FluidCaseB2
	| FluidCaseOverlays
	| ContentCase
	| FormsCase

/**
 * Theme classes for the document root of a fluid case: mode, shape and density,
 * plus `extra` (a brand) after them. Portaled popups render under <body>, so
 * these belong on <html>, not on the stage. `fixture` adds the FF page root (FF
 * reserves the scrollbar gutter, `scrollbar-gutter: stable`, which narrows
 * every fixed stage by the platform scrollbar, and paints the document in the
 * theme background).
 */
export function fluidRootClasses(options: {
	case: FluidCase
	mode: 'light' | 'dark'
	shape: ShapeName
	size: SizeName
	fixture: boolean
	/** A mode bundle in place of `themes[mode]` (a tinted gray's). */
	modeBundle?: Parameters<typeof stylex.attrs>
	extra?: Parameters<typeof stylex.attrs>
}): string[] {
	const root = stylex.attrs(
		...(options.modeBundle ?? themes[options.mode]),
		...(options.extra ?? []),
		shapeThemes[options.shape],
		sizeThemes[options.size],
		options.fixture && s.root,
	)
	return (root.class ?? '').split(' ').filter(Boolean)
}

/**
 * The stage and captured region of one case in one mode, without touching the
 * document: the caller themes the root ({@link fluidRootClasses}), as the
 * Storybook decorator does.
 */
export function FluidStage(props: {
	case: FluidCase
	mode: string
	/** Pin the stage to the viewport, as the reference fixture does. */
	fixture?: boolean
	/** Adds a control that removes the case: e2e cleanup checks. */
	unmount?: boolean
}) {
	// Marks the mounted, interactive fixture: scenes wait for it before input.
	const [ready, setReady] = createSignal(false)
	onSettled(() => {
		setReady(true)
	})
	const id = untrack(() => props.case)
	const params = { mode: untrack(() => props.mode) }
	const [mounted, setMounted] = createSignal(true)
	return (
		<div {...stylex.attrs(props.fixture ? s.stage : s.inline)}>
			<Show when={props.unmount}>
				<button
					type="button"
					data-fluid-unmount
					{...stylex.attrs(s.unmount)}
					onClick={() => setMounted(false)}
				>
					Unmount
				</button>
			</Show>
			<Show when={mounted()}>
				<div
					data-fluid-case={id}
					data-ready={ready() ? '' : undefined}
					{...stylex.attrs(s.region)}
				>
					{id === 'fluid-button' ? (
						<ButtonCase loading={params.mode === 'loading'} />
					) : id === 'fluid-switch' ? (
						<SwitchCase />
					) : id === 'fluid-select' ? (
						<SelectCase mode={params.mode} />
					) : id === 'fluid-accordion' ? (
						<AccordionCase mode={params.mode} />
					) : id === 'fluid-slider' ? (
						<SliderCase mode={params.mode} />
					) : id === 'fluid-checkbox-group' ? (
						<CheckboxGroupCase />
					) : id === 'fluid-tabs' ? (
						<TabsCase
							icons={params.mode !== 'default'}
							activeLabel={params.mode === 'active-label'}
						/>
					) : id in fluidCasesForms ? (
						fluidCasesForms[id as FormsCase]({ mode: params.mode })
					) : id in fluidCasesB2 ? (
						fluidCasesB2[id as FluidCaseB2]({ mode: params.mode })
					) : id in fluidCasesOverlays ? (
						fluidCasesOverlays[id as FluidCaseOverlays]({ mode: params.mode })
					) : (contentCases as readonly string[]).includes(id) ? (
						<ContentCaseView id={id as ContentCase} mode={params.mode} />
					) : null}
				</div>
			</Show>
		</div>
	)
}

function CheckboxGroupCase() {
	const [checked, setChecked] = createSignal<number[]>([...checkboxInitial])
	return (
		<DemoColumn>
			<CheckboxGroup
				aria-label="Notifications"
				value={checked().map(String)}
				onValueChange={(next) => setChecked(next.map(Number))}
			>
				<For each={listItems}>
					{(item, index) => (
						<CheckboxItem
							index={index()}
							value={String(index())}
							label={item.label}
						/>
					)}
				</For>
			</CheckboxGroup>
		</DemoColumn>
	)
}

function TabsCase(props: { icons: boolean; activeLabel: boolean }) {
	const [selected, setSelected] = createSignal('0')
	return (
		<div style={{ width: '360px' }}>
			<Tabs
				value={selected()}
				onValueChange={(next) => next !== null && setSelected(next)}
				activeLabel={props.activeLabel}
			>
				<TabsList aria-label="Account">
					<For each={tabItems}>
						{(item, index) => (
							<TabsTab
								value={String(index())}
								label={item.label}
								icon={props.icons ? fixtureIcon[item.icon] : undefined}
							/>
						)}
					</For>
				</TabsList>
				<For each={tabItems}>
					{(item, index) => (
						<TabsPanel value={String(index())}>
							<p style={{ 'margin-top': '16px' }}>{item.label} panel</p>
						</TabsPanel>
					)}
				</For>
			</Tabs>
		</div>
	)
}

function AccordionCase(props: { mode: string }) {
	// The mode is a URL parameter: fixed for the lifetime of the page.
	const mode = untrack(() => props.mode)
	// A function: the items are built inside the root they belong to.
	const items = () => (
		<For each={accordionItems}>
			{(item) => (
				<AccordionItem
					data-key={item.value}
					value={item.value}
					disabled={'disabled' in item ? item.disabled : undefined}
				>
					<AccordionHeader>
						<AccordionTrigger
							label={item.label}
							icon={fixtureIcon.chevronRight}
						/>
					</AccordionHeader>
					<AccordionPanel>{item.body}</AccordionPanel>
				</AccordionItem>
			)}
		</For>
	)
	return (
		<DemoColumn>
			{mode === 'multiple' ? (
				<Accordion multiple defaultValue={[...accordionInitial.multiple]}>
					{items()}
				</Accordion>
			) : (
				<Accordion
					collapsible={mode !== 'fixed'}
					defaultValue={[accordionInitial.single]}
					highlight={mode === 'trigger' ? 'trigger' : 'item'}
				>
					{items()}
				</Accordion>
			)}
		</DemoColumn>
	)
}

// The rows as UI SDK data on the root, so the trigger shows the chosen label
// before the list has ever opened (and in server HTML); the styled rows below
// carry the icons.
const selectData: ListData = selectGroups.flatMap((group, index) => [
	...(index > 0 ? [{ type: 'separator' as const }] : []),
	{
		type: 'group' as const,
		label: group.label ?? undefined,
		items: group.items.map((item) => ({
			value: item.value as string,
			label: item.label as string,
			disabled: 'disabled' in item ? item.disabled : undefined,
		})),
	},
])

function SelectCase(props: { mode: string }) {
	const mode = untrack(() => props.mode)
	const [value, setValue] = createSignal<string | null>(
		mode === 'empty' ? null : selectInitial,
	)
	return (
		<div {...stylex.attrs(s.select)}>
			<Select
				items={selectData}
				value={value()}
				onValueChange={setValue}
				placeholder={selectPlaceholder}
			>
				<SelectTrigger
					aria-label="Action"
					icon={fixtureIcon.settings}
					variant={mode === 'borderless' ? 'borderless' : 'bordered'}
					error={mode === 'error' ? selectError : undefined}
				/>
				<SelectContent>
					<For each={selectGroups}>
						{(group, g) => (
							<>
								{g() > 0 ? <SelectSeparator /> : null}
								<SelectGroup>
									{group.label ? (
										<SelectGroupLabel>{group.label}</SelectGroupLabel>
									) : null}
									<For each={group.items}>
										{(item) => (
											<SelectItem
												value={item.value as string}
												label={item.label}
												icon={fixtureIcon[item.icon]}
												disabled={
													'disabled' in item ? item.disabled : undefined
												}
											/>
										)}
									</For>
								</SelectGroup>
							</>
						)}
					</For>
				</SelectContent>
			</Select>
		</div>
	)
}

function SliderCase(props: { mode: string }) {
	const rows = untrack(() =>
		props.mode === 'features' ? sliderRows.features : sliderRows.default,
	)
	return (
		<div {...stylex.attrs(s.sliders)}>
			<For each={rows}>
				{(row) => (
					<div data-key={row.key}>
						<Slider<number | number[]>
							defaultValue={
								Array.isArray(row.value) ? [...row.value] : row.value
							}
							label={row.label}
							min={row.min}
							max={row.max}
							step={row.step}
							steps={row.steps}
							showSteps={row.showSteps}
							valuePosition={row.valuePosition}
							variant={row.variant}
							format={row.format && sliderFormats[row.format]}
							disabled={row.disabled}
						/>
					</div>
				)}
			</For>
		</div>
	)
}

function SwitchCase() {
	return (
		<div {...stylex.attrs(s.switches)}>
			<For each={switchRows}>
				{(row) => (
					<Switch
						data-key={row.key}
						label={row.label}
						defaultChecked={row.checked}
						disabled={'disabled' in row ? row.disabled : undefined}
					/>
				)}
			</For>
		</div>
	)
}

function ButtonCase(props: { loading: boolean }) {
	return (
		<Show
			when={!props.loading}
			fallback={
				<div {...stylex.attrs(s.row)}>
					<button
						type="button"
						aria-busy="true"
						disabled={true}
						{...button({ variant: 'primary' })}
					>
						Saving
					</button>
					<button
						type="button"
						aria-busy="true"
						disabled={true}
						{...button({
							variant: 'secondary',
							leadingIcon: fixtureIcon.plus !== undefined,
						})}
					>
						<fixtureIcon.plus {...buttonStyle().icon()} />
						Upload
					</button>
				</div>
			}
		>
			<div {...stylex.attrs(s.column)}>
				<For each={buttonRows}>
					{(row) => (
						<div data-row={row.variant} {...stylex.attrs(s.row)}>
							<For each={row.items}>
								{(item) => {
									const Icon = dynamic(() =>
										item.icon ? fixtureIcon[item.icon] : undefined,
									)
									const Leading = dynamic(
										() => item.leading && fixtureIcon[item.leading],
									)
									const Trailing = dynamic(
										() => item.trailing && fixtureIcon[item.trailing],
									)
									return item.icon ? (
										<button
											type="button"
											data-key={`${row.variant}-${item.key}`}
											aria-label={item.ariaLabel}
											{...button({
												variant: row.variant,
												iconOnly: fixtureIcon[item.icon] !== undefined,
											})}
										>
											<Icon {...buttonStyle().icon()} />
										</button>
									) : (
										<button
											type="button"
											data-key={`${row.variant}-${item.key}`}
											disabled={item.disabled}
											{...button({
												variant: row.variant,
												active: item.active,
												leadingIcon:
													(item.leading && fixtureIcon[item.leading]) !==
													undefined,
												trailingIcon:
													(item.trailing && fixtureIcon[item.trailing]) !==
													undefined,
											})}
										>
											<Leading {...buttonStyle().icon()} />

											{item.label}

											<Trailing {...buttonStyle().icon()} />
										</button>
									)
								}}
							</For>
						</div>
					)}
				</For>
			</div>
		</Show>
	)
}
