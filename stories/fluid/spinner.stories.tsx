import type { Meta } from 'storybook-solidjs-vite'

import { fluidStory } from './fluid-story'

// Scenarios: the `fluid-spinner` case (stories/previews/fluid-fixture-overlays.tsx).
// The glyph is FF Button's loading spinner: `ButtonLoading` compares it with
// the reference.
const meta = { title: 'Fluid/Spinner' } satisfies Meta

export default meta

export const Default = fluidStory('fluid-spinner', 'default', {})
export const ButtonLoading = fluidStory('fluid-button', 'loading')
