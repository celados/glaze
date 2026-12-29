# Solid: controlled `Command` relays `value` from inside the options effect (two flushes per query)

> Status (2026-11-20, `@celados/ui-sdk-*` 0.1.0-beta.13-celados.1): closed; 0.1.0-beta.12 (bc93b25) calls `onValueChange` in the same event as `onQueryChange` for typing, Escape and `setQuery`, but the full diagnostics sweep still reports the relay (`EFFECT_WRITES_OWN_SOURCE`, `EFFECT_RELAY_TEAR`) in `fluid-command--controlled`, so the two `Sdk.Command` allowlist entries stay. Minor.

Filed: https://github.com/vercel-labs/ui/issues/582

## What happens

With `query` and `value` both controlled, changing the query makes the root's `options` effect
call `setOptions`, which highlights the first match and calls `onValueChange` synchronously. The
app writes `value`, which feeds back into the same `options` memo. Solid 2's dev diagnostics
report both:

```
[EFFECT_WRITES_OWN_SOURCE] effect "options" re-ran because of its own write: it wrote "value" (null → "calendar"), which fed back into its inputs through memo "options".
[EFFECT_RELAY_TEAR] memo "computed" ran twice for one write of "query" … after effect "options" relayed it by writing "value"
```

The first frame after typing shows the new query with the previous highlight; the next flush
corrects it.

## Reproduction

```tsx
const [query, setQuery] = createSignal("")
const [value, setValue] = createSignal<string | null>(null)

<Command query={query()} onQueryChange={setQuery} value={value()} onValueChange={setValue}>
  <CommandInput aria-label="Search" />
  <CommandList>
    <CommandItem value="calendar" label="Calendar" />
    <CommandItem value="billing" label="Billing" />
  </CommandList>
</Command>
```

Type in the input in a Vite dev server with `solid-js` 2.0.0-rc.21.

## Expected

The highlight that follows a query change settles in the same flush (derived in the compute, or
the change callback deferred out of the effect), with no diagnostic.

## Versions

`@ui-sdk/solid` 0.1.0-beta.2, `solid-js` 2.0.0-rc.21.
