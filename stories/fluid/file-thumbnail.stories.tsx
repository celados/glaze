import type { Meta } from 'storybook-solidjs-vite'

import { fluidStory } from './fluid-story'

// Scenarios: the `fluid-file-thumbnail` case of the fluid fixture (stories/previews/fluid-fixture*.tsx).
const meta = { title: 'Fluid/File thumbnail' } satisfies Meta

export default meta

export const Default = fluidStory('fluid-file-thumbnail', 'default')
export const Radius = fluidStory('fluid-file-thumbnail', 'radius')
/** Glaze-only: a PDF thumbnail (the reference stubs pdf.js). */
export const Pdf = fluidStory('fluid-file-thumbnail', 'pdf', {})
/** Glaze-only: a corrupt PDF falls back to the file glyph. */
export const BadPdf = fluidStory('fluid-file-thumbnail', 'bad-pdf', {})
