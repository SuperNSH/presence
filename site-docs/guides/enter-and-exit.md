---
title: Enter and exit animations
summary: How Presence orders mounting, styles, cancelling and the exit callback.
---

## The three styles

`style` is the look while open. `startingStyle` is added on top of it for the first frame after mounting. `endingStyle` is added on top of it during the exit. Keep the `transition*` properties on `style`, or repeat them in `endingStyle`.

```tsx
import { signal, Text } from "nsh";
import { Presence } from "nsh-presence";

const open = signal(true);
const shown = { opacity: 1, translateY: 0, transitionProperty: "opacity, transform", transitionDuration: 240 };
const hidden = { opacity: 0, translateY: 16 };

export function Toast() {
  return (
    <Presence show={open()} style={shown} startingStyle={hidden} endingStyle={hidden} appear>
      <Text>Saved</Text>
    </Presence>
  );
}
```

```rust
use nsh_core::prelude::*;
use nsh_presence::presence;

#[component]
pub fn Toast() -> impl IntoElement {
    let open = signal(true);
    presence()
        .show(move || open.get())
        .appear(true)
        .style(|s| s.opacity(1.0).translate_y(px(0.0)).transition().duration(240.0))
        .starting_style(|s| s.opacity(0.0).translate_y(px(16.0)))
        .ending_style(|s| s.opacity(0.0).translate_y(px(16.0)))
        .child(text("Saved"))
}
```

## On the first render

If `show` is already true when the component is created, the children appear at once with no starting phase. Set `appear` to animate that first render too.

## Closing

When `show` turns false, Presence applies `endingStyle`, asks the view how long its transition takes, waits that long, unmounts the children and reports the exit once. A timer at two seconds backs this up.

The children leave at once, and the exit is still reported, when:

- `endingStyle` is empty.
- Reduced motion is on.

With a non-empty `endingStyle` but no transition and no finite animation, the exit also ends right away.

## Keyframe exits

A finite keyframe animation in `endingStyle` is waited for too. NSH ships `spin`, `ping`, `pulse` and `bounce`. `ping` grows and fades out, so it reads well as an exit. An endless animation is not waited for.

```tsx
import { signal, Text } from "nsh";
import { Presence } from "nsh-presence";

const open = signal(true);

export function Badge() {
  return (
    <Presence
      show={open()}
      endingStyle={{ animationName: "ping", animationDuration: 300, animationIterationCount: 1 }}
    >
      <Text>New</Text>
    </Presence>
  );
}
```

```rust
use nsh_core::prelude::*;
use nsh_presence::presence;

#[component]
pub fn Badge() -> impl IntoElement {
    let open = signal(true);
    presence()
        .show(move || open.get())
        .ending_style(|s| {
            s.animation(KeyframeAnimation::new(Keyframes::Ping).duration(300.0).iterations(1))
        })
        .child(text("New"))
}
```

## Reopening during an exit

Setting `show` back to true cancels the exit. The children are not remounted, so their state is kept, and the exit is not reported.

## Reacting to the end of an exit

```tsx
import { signal, Text } from "nsh";
import { Presence } from "nsh-presence";

const open = signal(true);
const exits = signal(0);

export function Panel() {
  return (
    <Presence
      show={open()}
      style={{ opacity: 1, transitionProperty: "opacity", transitionDuration: 300 }}
      endingStyle={{ opacity: 0 }}
      onExitComplete={() => exits.set(exits() + 1)}
    >
      <Text>Panel</Text>
    </Presence>
  );
}
```

```rust
use nsh_core::prelude::*;
use nsh_presence::presence;

#[component]
pub fn Panel() -> impl IntoElement {
    let open = signal(true);
    let exits = signal(0);
    presence()
        .show(move || open.get())
        .ending_style(|s| s.opacity(0.0).transition_opacity().duration(300.0))
        .on_exit_complete(move || exits.set(exits.get() + 1))
        .child(text("Panel"))
}
```

If the parent of a Presence is removed during an exit, nothing is reported.
