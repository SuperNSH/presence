---
title: Overview & Installation
summary: Keep a Native Shell child on screen until its exit animation has ended, from Rust and TSX.
---

## What it is

`nsh-presence` is one component, `Presence`. It mounts its children when `show` is true. When `show` turns false it applies an exit style, waits for the transition to end, and only then unmounts them.

It is one Rust component. TSX imports the same component, so both sides behave the same.

## Install

```bash
# TSX
nsh add nsh-presence

# Rust
cargo add nsh-presence
```

It needs the NSH release named in its [nsh.json](https://github.com/SuperNSH/presence/blob/master/nsh.json) or later.

## Quick start

```tsx
import { signal, Text, View } from "nsh";
import { Presence } from "nsh-presence";

const open = signal(false);

export function Card() {
  return (
    <View class="gap-3 p-4">
      <Text role="button" onPress={() => open.set(!open())}>Toggle</Text>
      <Presence
        show={open()}
        style={{ opacity: 1, transitionProperty: "opacity", transitionDuration: 200 }}
        startingStyle={{ opacity: 0 }}
        endingStyle={{ opacity: 0 }}
      >
        <Text>Hello</Text>
      </Presence>
    </View>
  );
}
```

```rust
use nsh_core::prelude::*;
use nsh_presence::presence;

#[component]
pub fn Card() -> impl IntoElement {
    let open = signal(false);
    view()
        .gap_4()
        .child(
            view()
                .on_press(move || open.set(!open.get()))
                .child(text("Toggle")),
        )
        .child(
            presence()
                .show(move || open.get())
                .style(|s| s.transition_opacity().duration(200.0))
                .starting_style(|s| s.opacity(0.0))
                .ending_style(|s| s.opacity(0.0).transition_opacity().duration(200.0))
                .child(text("Hello")),
        )
}
```

## Platform support

The component uses only `nsh-core` and has no platform-specific code, so it targets macOS, iOS, Android, Windows, Linux and web.

Nothing has run on a real device. The Rust and TSX tests run in CI.

## Limits

- `transition*` styles and finite keyframe animations are waited for. An endless animation is not.
- The exit wait is capped at two seconds.
- Nearby items move only after the exit has ended.
- For list rows, `LayoutAnimation` serves better than holding a row in place while it exits.

Next: [Enter and exit animations](/presence/latest/docs/guides/enter-and-exit/).
