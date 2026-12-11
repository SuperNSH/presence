use nsh_core::prelude::*;
use nsh_presence::presence;

#[native_module("rust-app/native")]
fn native(registry: &mut Registry) {
    registry.register::<App>();
}

fn button(
    id: &'static str,
    label: &'static str,
    on_press: impl Fn() + 'static,
) -> impl IntoElement {
    view()
        .test_id(id)
        .role(AccessibilityRole::Button)
        .label(label)
        .on_press(on_press)
        .child(text(label))
}

#[component]
pub fn App() -> impl IntoElement {
    let open = signal(false);
    view()
        .flex_1()
        .items_center()
        .justify_center()
        .gap_4()
        .child(button("toggle", "Toggle", move || open.set(!open.get())))
        .child(
            presence()
                .show(move || open.get())
                .style(|s| s.transition_opacity().duration(240.0))
                .starting_style(|s| s.opacity(0.0))
                .ending_style(|s| s.opacity(0.0).transition_opacity().duration(240.0))
                .child(text("Card")),
        )
}
