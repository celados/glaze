import type { Meta } from 'storybook-solidjs-vite'

import { GesturePreview } from '../../previews/gesture-previews'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Wheel Picker' } satisfies Meta

export default meta

/** Spin the month, day and year wheels to choose a birthday. */
export const Default = previewStory(() => <GesturePreview id="wheel-picker" />)
