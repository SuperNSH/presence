use nsh_core::{element::Style, prelude::*, PropertyValue, StyleKey};
use nsh_presence::presence;

#[native_module("rust-app/native")]
fn native(registry: &mut Registry) {
    registry.register::<App>();
}

fn card_style() -> Style {
    Style::default().with(StyleKey::TransitionDuration, PropertyValue::Number(240.0.into()))
}

fn faded() -> Style {
    card_style().with(StyleKey::Opacity, PropertyValue::Number(0.0.into()))
}

fn button(id: &'static str, label: &'static str, on_press: impl Fn() + 'static) -> impl IntoElement {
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
                .style(card_style())
                .starting_style(faded())
                .ending_style(faded())
                .child(text("Card")),
        )
}
