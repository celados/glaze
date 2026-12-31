# NavigationMenu on UI SDK

Batch `next-batch/controls` (composites with an indicator, twin Tabs), UI SDK 0.1.0-beta.2
through the repack.

| Field        | Value                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/navigation-menu`                                                                    |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/navigation-menu.md`                                    |
| Files        | `src/{primitives,stylex,components}/navigation-menu.ts(x)`, `src/styles/navigation-menu.stylex.ts` |

Not to be confused with `nav-menu` (Glaze's vertical list of route links, not rebuilt here).

## Shape

```tsx
<NavigationMenu aria-label="Main">
	<NavigationMenuList>
		<NavigationMenuItem value="guides">
			<NavigationMenuTrigger label="Guides" />
			<NavigationMenuContent>
				<NavigationMenuLink
					href="/intro"
					label="Introduction"
					description="What Glaze is."
					icon={IconBookOpen}
				/>
			</NavigationMenuContent>
		</NavigationMenuItem>
		<NavigationMenuItem value="blog">
			<NavigationMenuLink href="/blog" label="Blog" current />
		</NavigationMenuItem>
	</NavigationMenuList>
	<NavigationMenuViewport />
</NavigationMenu>
```

- UI SDK's anatomy; the root renders `NavigationMenuIndicator` after its children (a decorative
  part: the soft pill under the open trigger, from `--active-item-*`).
- The trigger withholds `children` (`label`, Glaze's chevron); the link is a designed row
  (`label`, `description`, `icon`); the content is the app's region (`columns` for two).
- To change the bar's resting ink, scope `[colors.mutedForeground]` to the trigger and
  top-level link via `styles`. Hover, focus, open and current colors still come from Glaze
  and the panel keeps its own palette (story `BarStyles`).
- For a featured card, use UI SDK's `NavigationMenuLink` with
  `navigationMenuStyle().link(...)` inside `NavigationMenuContent`. This retains the panel's
  sliding highlight and closes it on same-page navigation (story `FeaturedCard`).
- Motion is CSS on UI SDK's attributes: the viewport resizes and moves on the `moderate` spring
  (`--viewport-width` / `--viewport-height`), enters from 96% and leaves on `moderateExit`; panels
  slide on `data-motion`. Reduced motion keeps the fades. No motion module.

## Scenarios

| Inherited scenario                                                            | Now                                                                    |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Default, Open, NoViewport, DisabledItem, Centered                             | stories of the same names                                              |
| RootProvider                                                                  | story Controller; spec                                                 |
| a trigger opens its submenu from the keyboard; Escape closes; links reachable | contract                                                               |
| the pointer moves between submenus through one resizing viewport              | spec                                                                   |
| the viewport resizes on the moderate tier, and not under reduced motion       | spec                                                                   |
| a disabled trigger takes no pointer input                                     | spec                                                                   |
| without a viewport the submenu opens in place on the popup surface            | spec                                                                   |
| unmount removes the bar layers and the viewport                               | spec (leak check)                                                      |
| a hover opens; a click right after keeps it open; a later click closes        | spec                                                                   |
| the keyboard still toggles a trigger a hover opened                           | UI SDK's tested behavior; contract covers Enter/Space                  |
| a submenu in columns lights the link under the pointer                        | CSS `:hover` per link (story Default, Components)                      |
| a hover glides the viewport across to the next trigger                        | spec (same viewport element, new size); the move is the CSS transition |
| a tap toggles a trigger                                                       | UI SDK's tested behavior; not repeated                                 |
| Readout                                                                       | story Default (the open item mirrored)                                 |

## Gaps

- No frame-sampled test of the viewport's glide; the token is asserted on the computed style.
- `checkPattern('disclosure')` runs on the first trigger only.
