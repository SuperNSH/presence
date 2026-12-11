# Goals

1. A child stays on screen until its exit has ended, and no longer. The exit waits for the view's transition time, capped at two seconds.
2. The same props and the same behavior in Rust and TSX.
3. A stale exit never unmounts or reports. Showing again during an exit keeps the child and its state.
4. Reduced motion skips both phases.
5. Nothing runs after the parent is unmounted.

Each behavior has a test, named the same in both languages:

| Behavior | Rust (`tests/presence.rs`) | TSX (`examples/tsx-app/tests/app.test.tsx`) |
|---|---|---|
| The child shows at once on the first render | `shows_the_child_at_once_on_the_first_render` | `the child shows at once on the first render` |
| The exit waits, then unmounts | `the_exit_waits_for_the_transition_then_unmounts` | `the exit waits for the transition, unmounts and reports once` |
| Showing again keeps the child | `showing_again_during_the_exit_keeps_the_child` | `showing again during the exit keeps the child and reports nothing` |
| No transition exits at once | `an_exit_without_a_transition_ends_at_once` | `an exit without an ending style ends at once` |
| A parent unmounted during the exit reports nothing | not covered | `a parent unmounted during the exit reports nothing` |
| Reduced motion | not covered (the harness takes no environment switch here) | `reduced motion removes the child at once` |

The Rust tests cover the first four rows. The Rust tests run on the three desktop runners in CI, the TSX tests on Linux. Passing them does not mean an app showed the animation on a device.
