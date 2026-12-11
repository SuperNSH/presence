# Parity

Rust and TSX expose the same props. The names differ only by case.

| Prop | Rust | TSX |
|---|---|---|
| Open or closed | `show(...)` | `show` |
| The look while open | `style(...)` | `style` |
| The look on entry | `starting_style(...)` | `startingStyle` |
| The look on exit | `ending_style(...)` | `endingStyle` |
| Animate the first render | `appear(...)` | `appear` |
| Exit finished | `PresenceEvent::ExitComplete` | `onExitComplete` |
| The children | `.child(...)` | children |

Both use the same component, so the platforms behave the same. No row has run on a device.
