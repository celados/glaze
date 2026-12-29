export type WheelPickerOption =
	| string
	| { label: string; value: string; disabled?: boolean }
export const optionValue = (option: WheelPickerOption) =>
	typeof option === 'string' ? option : option.value
export const optionLabel = (option: WheelPickerOption) =>
	typeof option === 'string' ? option : option.label
export const optionDisabled = (option: WheelPickerOption) =>
	typeof option === 'string' ? false : Boolean(option.disabled)

/**
 * The drum's measures: `rows` options show on each side of the center, each
 * turned `itemAngle` further, and the frame is as tall as that arc projects.
 */
export function wheelGeometry(visibleCount = 5, itemHeight = 36) {
	const rows = Math.max(1, Math.floor(visibleCount / 2)),
		hideBeyond = rows + 1,
		itemAngle = 90 / hideBeyond,
		radius = itemHeight / Math.tan((itemAngle * Math.PI) / 180)
	return {
		itemAngle,
		hideBeyond,
		height: Math.round(
			2 * radius * Math.sin((rows * itemAngle * Math.PI) / 180) + itemHeight,
		),
		itemHeight,
	}
}
