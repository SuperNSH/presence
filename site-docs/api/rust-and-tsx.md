---
title: Rust & TSX API
summary: Every public export of nsh-presence.
---

## TSX (`"nsh-presence"`)

One export: `Presence`.

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `show` | boolean | required | Open or closed |
| `style` | style object | empty | Look while open |
| `startingStyle` | style object | empty | Added for the first frame on entry |
| `endingStyle` | style object | empty | Added during the exit |
| `appear` | boolean | `false` | Animate the first render too |
| `onExitComplete` | function | none | Called once when an exit ends |
| `children` | elements | required | What is kept mounted |

## Rust (`nsh_presence`)

- `presence()`: builder for the component, with `.show`, `.style`, `.starting_style`, `.ending_style`, `.appear`, `.on_exit_complete` and `.child`.
- `Presence`: the component.
- `PresenceProps`: its props.
- `PresenceEvent`: `ExitComplete`.

## Source

[src/lib.rs](https://github.com/SuperNSH/presence/blob/master/src/lib.rs), [tsx/index.ts](https://github.com/SuperNSH/presence/blob/master/tsx/index.ts), [docs/parity.md](https://github.com/SuperNSH/presence/blob/master/docs/parity.md).
