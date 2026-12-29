import { createSignal, For } from 'solid-js'

import type { IconComponent } from '../../src/primitives/icon'

import { Button } from '../../src/components/button'
import { IconChevronDown, IconPlus } from '../../src/components/icons'
import {
	Menu,
	MenuContent,
	MenuItem,
	MenuRadioGroup,
	MenuRadioItem,
	MenuTrigger,
} from '../../src/components/menu'

export type ComposerModel = { value: string; label: string }

/**
 * A model picker for `InputMessage`'s `rightSlot`: a ghost compact Button with
 * a chevron that opens a radio group (Fluid's queued-chat demo).
 */
export function ComposerModelPicker(props: {
	models: ComposerModel[]
	value: string
	onValueChange: (value: string) => void
	'aria-label'?: string
}) {
	const [open, setOpen] = createSignal(false)
	const label = () =>
		(
			props.models.find((model) => model.value === props.value) ??
			props.models[0]
		)?.label
	return (
		<Menu open={open()} onOpenChange={(next) => setOpen(next)}>
			<MenuTrigger
				render={(trigger) => (
					<Button
						{...trigger}
						aria-label={`${props['aria-label'] ?? 'Model'}: ${label()}`}
						variant="ghost"
						size="compact"
						active={open()}
						label={label()}
						trailingIcon={IconChevronDown}
					/>
				)}
			/>
			<MenuContent>
				<MenuRadioGroup
					value={props.value}
					onValueChange={(value) => props.onValueChange(value)}
				>
					<For each={props.models}>
						{(model) => (
							<MenuRadioItem
								value={model.value}
								label={model.label}
								closeOnSelect
							/>
						)}
					</For>
				</MenuRadioGroup>
			</MenuContent>
		</Menu>
	)
}

export type ComposerAction = {
	value: string
	label: string
	icon?: IconComponent
}

/**
 * An actions menu for `InputMessage`'s `leftSlot`: a plus icon Button that
 * opens a menu of one-shot actions.
 */
export function ComposerActionsMenu(props: {
	actions: ComposerAction[]
	onAction: (action: string) => void
	'aria-label'?: string
}) {
	const [open, setOpen] = createSignal(false)
	return (
		<Menu
			open={open()}
			onOpenChange={(next) => setOpen(next)}
			onAction={(value) => props.onAction(String(value))}
		>
			<MenuTrigger
				render={(trigger) => (
					<Button
						{...trigger}
						aria-label={props['aria-label'] ?? 'Add to prompt'}
						variant="ghost"
						size="compact"
						active={open()}
						leadingIcon={IconPlus}
					/>
				)}
			/>
			<MenuContent>
				<For each={props.actions}>
					{(action) => (
						<MenuItem
							value={action.value}
							label={action.label}
							icon={action.icon}
						/>
					)}
				</For>
			</MenuContent>
		</Menu>
	)
}
