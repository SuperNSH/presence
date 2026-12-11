use std::time::{Duration, SystemTime};

use nsh_core::{PropertyValue, StyleKey, element::Style, prelude::*};
use nsh_engine::{Clock, EngineConfig, Root};
use nsh_presence::presence;
use nsh_testing::{Headless, WAIT};

fn fade_out() -> Style {
    Style::default()
        .with(StyleKey::Opacity, PropertyValue::Number(0.0.into()))
        .with(
            StyleKey::TransitionDuration,
            PropertyValue::Number(300.0.into()),
        )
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

fn screen(ending: Style) -> impl IntoElement {
    let show = signal(true);
    view()
        .child(button("hide", "Hide", move || show.set(false)))
        .child(button("show", "Show", move || show.set(true)))
        .child(
            presence()
                .show(move || show.get())
                .ending_style(ending)
                .child(text("card")),
        )
}

#[component]
pub fn Exiting() -> impl IntoElement {
    screen(fade_out())
}

#[component]
pub fn Instant() -> impl IntoElement {
    screen(Style::default())
}

fn engine(root: Root) -> Result<Headless, String> {
    let config = EngineConfig {
        clock: Clock::manual(SystemTime::UNIX_EPOCH),
        ..EngineConfig::new(root)
    };
    Headless::start(config).map_err(|e| format!("the engine did not start: {e}"))
}

#[test]
fn shows_the_child_at_once_on_the_first_render() -> Result<(), String> {
    let mut app = engine(Root::of::<Exiting>())?;
    app.wait_for("text:card")
}

#[test]
fn the_exit_waits_for_the_transition_then_unmounts() -> Result<(), String> {
    let mut app = engine(Root::of::<Exiting>())?;
    app.wait_for("text:card")?;
    app.press("id:hide")?;
    app.run_for(Duration::from_millis(100))?;
    if app.screen().matches("text:card") != Ok(true) {
        return Err("the card left before its exit ended".to_owned());
    }
    app.wait_for_gone("text:card", WAIT)
}

#[test]
fn showing_again_during_the_exit_keeps_the_child() -> Result<(), String> {
    let mut app = engine(Root::of::<Exiting>())?;
    app.wait_for("text:card")?;
    app.press("id:hide")?;
    app.run_for(Duration::from_millis(100))?;
    app.press("id:show")?;
    app.run_for(Duration::from_secs(1))?;
    app.wait_for("text:card")
}

#[test]
fn an_exit_without_a_transition_ends_at_once() -> Result<(), String> {
    let mut app = engine(Root::of::<Instant>())?;
    app.wait_for("text:card")?;
    app.press("id:hide")?;
    app.wait_for_gone("text:card", WAIT)
}
