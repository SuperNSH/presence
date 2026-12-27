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
