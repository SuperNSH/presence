# Decisions

Each entry says what was chosen and why.

## Decided

1. **One Rust component, served to TSX.** The wrapper view, its ElementRef and its transition time live in the core. A TSX copy would need a second implementation to keep in step.
2. **The exit waits for the view's transition time.** `ElementRef::transition_time` is the core's answer, capped at two seconds. A timer at the cap backs it up, so a child never stays forever.
3. **A generation counter.** Each change of `show` takes a new number. A pending frame, timer or exit acts only if its number is still the current one.
4. **Showing again during an exit goes back to the open state.** The children are not remounted, so their state survives.
5. **No starting phase on the first render unless `appear`.** A panel that is open when the screen appears should not animate in.
6. **Reduced motion removes the child at once** and still calls `onExitComplete`.
7. **NSH 0.10.1 only.** The crate pins `nsh-core = "0.10.1"`, the newest release on crates.io when this was written. Keyframe animations wait for a release that exposes their end. The pin moved from 0.9.0 to 0.10.0 on 2026-12-18, and to 0.10.1 on 2026-12-18.
8. **No crates.io release until a numbered changelog entry exists.** The Changelog Release workflow publishes only for a `## [x.y.z]` heading.

## Open

- Whether an exit should also wait for keyframe animations. Waits for NSH's release that contains longbridge/nsh#5556.
