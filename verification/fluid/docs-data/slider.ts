// FF Slider docs page (upstream app/docs/slider/page.tsx): every example's
// values, shared by the Glaze story (stories/fluid/slider.stories.tsx) and the
// reference cases (reference/docs/slider.tsx). Framework-free.

/** The page's `w-72` wrapper (18rem). */
export const sliderDocsWidth = 288

/** "Compact" */
export const sliderDocsValue = 25
/** "Range" */
export const sliderDocsRange = [25, 75] as const
/** "Steps": two sliders, stepping by 25 and by 10. */
export const sliderDocsSteps = {
	first: 50,
	firstStep: 25,
	second: 50,
	secondStep: 10,
}
/** "Non-uniform Steps": the page's ampere ratings. */
export const sliderDocsAmpereRatings = [0.1, 0.5, 0.7, 1.1, 1.3]
export const sliderDocsRating = 0.7
/** "Value Display": left, right, tooltip. */
export const sliderDocsValueDisplay = { left: 40, right: 60, tooltip: 50 }
/** "Format" */
export const sliderDocsFormatted = 75
/** "Default" (comfortable step) */
export const sliderDocsRoundness = { value: 2, min: 0, max: 4 }
/** "Default — Scrubber" */
export const sliderDocsVolume = 50
/** "Default — Format" */
export const sliderDocsQualityLabels = ['Off', 'Low', 'Medium', 'High', 'Ultra']
export const sliderDocsQuality = 2
