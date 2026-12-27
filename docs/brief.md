# Presence: brief

nsh-presence keeps a child of a Native Shell app mounted while its exit animation runs, then unmounts it. It is one Rust component that Rust and TSX both use.

## Who it is for

Apps that show and hide a panel, a card, a sheet or a notice, and want the exit to finish before the child is removed.

## What it is not

- Not a list animation. Rows that move are better served by `LayoutAnimation`.
- Not an animation library. It waits for NSH's `transition*` styles and finite keyframe animations and draws nothing itself.
- Not a styled component. It has no look of its own.
