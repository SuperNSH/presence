use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::{Duration, SystemTime};

use nsh_core::prelude::*;
use nsh_engine::{Clock, EngineConfig, Root};
use nsh_presence::presence;
use nsh_testing::{Headless, WAIT};

static WAITING_EXITS: AtomicUsize = AtomicUsize::new(0);
static AGAIN_EXITS: AtomicUsize = AtomicUsize::new(0);
static AGAIN_MOUNTS: AtomicUsize = AtomicUsize::new(0);
static INSTANT_EXITS: AtomicUsize = AtomicUsize::new(0);
static DISPOSED_EXITS: AtomicUsize = AtomicUsize::new(0);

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

fn panel(
    show: Signal<bool>,
    exits: &'static AtomicUsize,
    fading: bool,
    child: impl IntoElement,
) -> impl IntoElement {
    let element = presence()
        .show(move || show.get())
        .on_exit_complete(move || {
            exits.fetch_add(1, Ordering::SeqCst);
        });
    if fading {
        element
            .ending_style(|s| s.opacity(0.0).transition_opacity().duration(300.0))
            .child(child)
    } else {
        element.child(child)
    }
}

fn screen(
    show: Signal<bool>,
    exits: &'static AtomicUsize,
    fading: bool,
    child: impl IntoElement,
) -> impl IntoElement {
    view()
        .child(button("hide", "Hide", move || show.set(false)))
        .child(button("show", "Show", move || show.set(true)))
        .child(panel(show, exits, fading, child))
}

#[component]
pub fn Waiting() -> impl IntoElement {
    screen(signal(true), &WAITING_EXITS, true, text("card"))
}

#[component]
pub fn Instant() -> impl IntoElement {
    screen(signal(true), &INSTANT_EXITS, false, text("card"))
}

#[component]
pub fn Again() -> impl IntoElement {
    screen(signal(true), &AGAIN_EXITS, true, tally())
}

#[component]
pub fn Tally() -> impl IntoElement {
    AGAIN_MOUNTS.fetch_add(1, Ordering::SeqCst);
    text("card")
}

#[component]
pub fn Parented() -> impl IntoElement {
    let parent = signal(true);
    let show = signal(true);
    view()
        .child(button("hide", "Hide", move || show.set(false)))
        .child(button("drop", "Drop", move || parent.set(false)))
        .child(when(parent, move || {
            panel(show, &DISPOSED_EXITS, true, text("card"))
        }))
}

fn engine(root: Root) -> Result<Headless, String> {
    let config = EngineConfig {
        clock: Clock::manual(SystemTime::UNIX_EPOCH),
        ..EngineConfig::new(root)
    };
    Headless::start(config).map_err(|e| format!("the engine did not start: {e}"))
}

fn count(counter: &AtomicUsize, expected: usize, what: &str) -> Result<(), String> {
    let actual = counter.load(Ordering::SeqCst);
    if actual == expected {
        Ok(())
    } else {
        Err(format!("{what}: expected {expected}, got {actual}"))
    }
}

fn shown(app: &Headless, selector: &str) -> bool {
    app.screen().matches(selector) == Ok(true)
}

#[test]
fn shows_the_child_at_once_on_the_first_render() -> Result<(), String> {
    let mut app = engine(Root::of::<Waiting>())?;
    app.wait_for("text:card")
}

#[test]
fn the_exit_waits_for_the_transition_then_unmounts() -> Result<(), String> {
    let mut app = engine(Root::of::<Waiting>())?;
    app.wait_for("text:card")?;
    app.press("id:hide")?;
    app.run_for(Duration::from_millis(100))?;
    if !shown(&app, "text:card") {
        return Err("the card left before its 300 ms transition ended".to_owned());
    }
    count(
        &WAITING_EXITS,
        0,
        "exit reports before the transition ended",
    )?;
    app.wait_for_gone("text:card", WAIT)?;
    count(&WAITING_EXITS, 1, "exit reports once unmounted")
}

#[test]
fn showing_again_during_the_exit_keeps_the_children_and_reports_nothing() -> Result<(), String> {
    let mut app = engine(Root::of::<Again>())?;
    app.wait_for("text:card")?;
    app.press("id:hide")?;
    app.run_for(Duration::from_millis(100))?;
    app.press("id:show")?;
    app.run_for(Duration::from_secs(1))?;
    if !shown(&app, "text:card") {
        return Err("the card is gone after showing again".to_owned());
    }
    count(&AGAIN_MOUNTS, 1, "mounts of the children")?;
    count(&AGAIN_EXITS, 0, "exit reports")
}

#[test]
fn an_exit_without_a_transition_ends_at_once() -> Result<(), String> {
    let mut app = engine(Root::of::<Instant>())?;
    app.wait_for("text:card")?;
    app.press("id:hide")?;
    app.wait_for_gone("text:card", WAIT)?;
    count(&INSTANT_EXITS, 1, "exit reports")
}

#[test]
fn a_parent_disposed_during_the_exit_reports_nothing() -> Result<(), String> {
    let mut app = engine(Root::of::<Parented>())?;
    app.wait_for("text:card")?;
    app.press("id:hide")?;
    app.run_for(Duration::from_millis(100))?;
    app.press("id:drop")?;
    app.run_for(Duration::from_secs(3))?;
    if shown(&app, "text:card") {
        return Err("the child is still shown after its parent was disposed".to_owned());
    }
    count(
        &DISPOSED_EXITS,
        0,
        "exit reports after the parent was disposed",
    )
}
