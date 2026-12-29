import type { Meta } from 'storybook-solidjs-vite'

import { LightboxLanding } from '../previews/lightbox-landing-preview'
import { previewStory } from '../previews/preview-story'

// The ramka.dev landing demo on Glaze's Lightbox primitive.
const meta = { title: 'Components/Lightbox' } satisfies Meta

export default meta

/**
 * Click any tile: it morphs into the viewer. Swipe or use the arrow keys,
 * pinch, ctrl-wheel or double-tap to zoom, drag down to dismiss. The top-right
 * toggle switches Peek (neighbours show) and Theater (one photo per screen).
 */
export const Landing = previewStory(() => <LightboxLanding />)
