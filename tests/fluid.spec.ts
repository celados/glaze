import { test } from '@playwright/test'

import { defineFluidSemantics } from '../verification/fluid/semantics'
import { defineB2Semantics } from '../verification/fluid/semantics-b2'
import { defineContentSemantics } from '../verification/fluid/semantics-content'
import { defineOverlaySemantics } from '../verification/fluid/semantics-overlays'
import { fluidStoryUrl } from './storybook/story'

// Solid bindings through the Fluid stories (`fluidStory(case, mode)`).
defineFluidSemantics(test, fluidStoryUrl)
defineB2Semantics(test, fluidStoryUrl)
defineContentSemantics(test, fluidStoryUrl)
defineOverlaySemantics(test, fluidStoryUrl)
