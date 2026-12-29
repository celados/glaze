# Carousel on UI SDK

> List batch (2026-11-15, `next-batch/lists`): the look is `carouselStyle()` / `carouselStyleList()`;
> the component imports public layers only, and `stories/fluid/carousel-composed.tsx` builds it from
> the public layers ("Composed from the layers").

Slides that scroll a page at a time. UI SDK owns the region and slide groups, inert slides out of view, scrolling and snapping, the arrow keys, Previous/Next, the indicator tablist, rotation and the live region; Glaze adds slides sized per view, secondary icon steps and play toggle, and dots whose current one stretches and fills while rotating.

| Field            | Value                                                                                                                                                                              |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI SDK entry     | `@ui-sdk/solid/carousel` (0.1.0-beta.2-celados.2)                                                                                                                                  |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/carousel.md`                                                                                                                           |
| Twin             | Tabs (the dots as a tablist); buttons from Button                                                                                                                                  |
| Styled file      | `src/components/carousel.tsx`                                                                                                                                                      |
| Style file       | `src/styles/carousel.stylex.ts`, `src/stylex/carousel.ts` (`@celados/glaze/stylex/carousel`)                                                                                       |
| Seam             | `src/primitives/carousel.ts`                                                                                                                                                       |
| Tests            | `tests/storybook/carousel.spec.ts`, `tests/conformance/carousel.contract.ts`, `tests/ssr/hydration/components/carousel.spec.ts`, `tests/storybook/pending-values/carousel.spec.ts` |
| Server rendering | exempt from `test:ssr` (the hydration fixture covers server HTML)                                                                                                                  |

## Shape

```tsx
<Carousel aria-label="Photos" slidesPerView={2} defaultPlaying interval={4000}>
	<CarouselViewport>
		<CarouselContent>
			<CarouselItem>…</CarouselItem>
		</CarouselContent>
	</CarouselViewport>
	<CarouselPrevious />
	<CarouselIndicatorGroup aria-label="Choose a page" count={5} />
	<CarouselNext />
	<CarouselPlayToggle />
</Carousel>
```

## Scenarios

Inherited from [inheritance](../inheritance.md); old story names are
not carried over, every state has a story in `stories/fluid/carousel.stories.tsx`.

| Scenario                                                 | On UI SDK                                                     | Test                                  |
| -------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------- |
| Region, slides, dots wired to the pages                  | UI SDK                                                        | spec: semantics…, contract (ltr, rtl) |
| Triggers page through and disable at the ends            | `aria-disabled`, still focusable                              | spec: Previous and Next…              |
| Two slides a page: one dot per page                      | `slidesPerView` (look) + UI SDK pages                         | spec: two slides a view…              |
| Autoplay advances, holds while hovered, stops on unmount | UI SDK rotation                                               | spec: autoplay…, leak                 |
| Autoplay does not run under reduced motion               | UI SDK                                                        | spec: autoplay does not run…          |
| Dots: group, names, current dot, click and keyboard      | tablist                                                       | spec: the dots…                       |
| RootProvider                                             | dropped: mechanism; `controller={createCarouselController()}` | spec: controller…                     |

## Gaps

- Built in this batch although it is a composite rather than a list (dispatcher's call).
- `CarouselIndicatorGroup` writes `count` dots; UI SDK hides those past the page count.
