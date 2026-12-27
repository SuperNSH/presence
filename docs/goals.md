# Goals

1. A child stays on screen until its exit has ended, and no longer. The exit waits for the view's transition time, capped at two seconds.
2. The same props and the same behavior in Rust and TSX.
3. A stale exit never unmounts or reports. Showing again during an exit keeps the child and its state.
4. Reduced motion skips both phases.
5. Nothing runs after the parent is unmounted.

Each behavior has a test in both languages:

| Behavior | Rust (`tests/presence.rs`) | TSX (`examples/tsx-app/tests/`) |
|---|---|---|
| The child shows at once on the first render | `shows_the_child_at_once_on_the_first_render` | `app.test.tsx`: `the child shows at once on the first render` |
| A child enters from its starting style | `a_child_enters_from_its_starting_style_on_the_first_frame` | `entrance.test.tsx`: `a child enters from its starting style on the first frame` |
| `appear` animates the first render | `appear_animates_the_first_render` | `entrance.test.tsx`: `appear animates the first render` |
| The exit waits, then unmounts | `the_exit_waits_for_the_transition_then_unmounts` | `app.test.tsx`: `the exit waits for the transition, unmounts and reports once` |
| A finite keyframe animation is waited for | `the_exit_waits_for_a_keyframe_animation_then_unmounts` | `app.test.tsx`: `the exit waits for a keyframe animation, unmounts and reports once` |
| An endless animation is not waited for | `an_exit_with_an_endless_animation_ends_at_once` | `app.test.tsx`: `an exit with an endless animation ends at once` |
| Showing again keeps the child | `showing_again_during_the_exit_keeps_the_children_and_reports_nothing` | `app.test.tsx`: `showing again during the exit keeps the child and reports nothing` |
| No transition exits at once | `an_exit_without_a_transition_ends_at_once` | `app.test.tsx`: `an exit without an ending style ends at once` |
| A parent unmounted during the exit reports nothing | `a_parent_disposed_during_the_exit_reports_nothing` | `app.test.tsx`: `a parent unmounted during the exit reports nothing` |
| Reduced motion skips the entrance | `reduced_motion_skips_the_entrance` | `entrance.test.tsx`: `reduced motion skips the entrance` |
| Reduced motion removes the child at once | `reduced_motion_removes_the_child_at_once` | `app.test.tsx`: `reduced motion removes the child at once` |

The Rust tests run on the three desktop runners in CI. These tests read the styles the app set, not pixels. What is drawn on each platform is checked by `examples/screen-app`.
