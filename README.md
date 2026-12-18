# nsh-presence

Keeps a child of a [Native Shell](https://nsh.dev) (NSH) app on screen until its exit animation has ended, from Rust and from TSX.

Not on crates.io yet. Install it from a checkout with a path dependency.

## Install

In the app's `nsh.json`:

```json
{
  "name": "My app",
  "id": "dev.example.app",
  "version": "0.1.0",
  "build": 1,
  "entry": "App.tsx",
  "dependencies": {
    "nsh-presence": { "path": "path/to/presence" }
  }
}
```

In Rust, add the same path to `Cargo.toml`: `nsh-presence = { path = "path/to/presence" }`.

## Use

TSX:

```tsx
import { Presence } from "nsh-presence";

<Presence
  show={open()}
  style={{ opacity: 1, transitionProperty: "opacity", transitionDuration: 200 }}
  startingStyle={{ opacity: 0 }}
  endingStyle={{ opacity: 0 }}
  onExitComplete={() => {}}
>
  <Card />
</Presence>
```

Rust takes the same props in snake_case, through the component's constructor:

```rust
use nsh_presence::presence;

presence()
    .show(move || open.get())
    .style(style)
    .starting_style(starting)
    .ending_style(ending)
    .child(card());
```

## Behavior

- `show` true mounts the children with `startingStyle` for one frame, then `style` alone, so `transition*` styles animate the entrance. On the first render it shows at once, unless `appear` is true.
- `show` false applies `endingStyle`, waits for the view's transition time (two seconds at most), unmounts the children and calls `onExitComplete` once.
- `show` true during an exit cancels it. The children keep their state, and `onExitComplete` does not fire.
- Reduced motion has no starting or ending phase.
- A child with no transition exits at once.
- Nearby items move only after the exit has ended.

On NSH 0.10.1 only `transition*` styles are waited for. Waiting for keyframe animations comes with the NSH release that contains longbridge/nsh#5556.

For list rows, `LayoutAnimation` serves better than an exit that holds a row in place.

Nothing has run on a real device. The Rust and TSX tests run in CI.

## Demo

`examples/demo` is one screen with a card that fades and slides, and a second card that is toggled quickly. CI packages it for the nine targets of the template and publishes the web build to GitHub Pages.

## Develop

```sh
cargo test
cd examples/tsx-app && nsh test
```
