use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::{Duration, SystemTime};

use nsh_core::prelude::*;
use nsh_engine::{Clock, EngineConfig, Root};
use nsh_presence::presence;
use nsh_testing::{Headless, WAIT};

const HIDE_AT: Duration = Duration::from_millis(1000);
const SHOW_AGAIN_AT: Duration = Duration::from_millis(1100);
const DROP_AT: Duration = Duration::from_millis(1100);
const FRAME: Duration = Duration::from_millis(16);

static WAITING_EXITS: AtomicUsize = AtomicUsize::new(0);
static AGAIN_EXITS: AtomicUsize = AtomicUsize::new(0);
static AGAIN_MOUNTS: AtomicUsize = AtomicUsize::new(0);
static INSTANT_EXITS: AtomicUsize = AtomicUsize::new(0);
static DISPOSED_EXITS: AtomicUsize = AtomicUsize::new(0);
static REDUCED_EXITS: AtomicUsize = AtomicUsize::new(0);
static KEYFRAME_EXITS: AtomicUsize = AtomicUsize::new(0);
static ENDLESS_EXITS: AtomicUsize = AtomicUsize::new(0);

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

#[component]
pub fn Waiting() -> impl IntoElement {
    let show = signal(true);
    set_timeout(HIDE_AT, move || show.set(false));
    panel(show, &WAITING_EXITS, true, text("card"))
}

#[component]
pub fn Instant() -> impl IntoElement {
    let show = signal(true);
    set_timeout(HIDE_AT, move || show.set(false));
    panel(show, &INSTANT_EXITS, false, text("card"))
}

#[component]
pub fn Again() -> impl IntoElement {
    let show = signal(true);
    set_timeout(HIDE_AT, move || show.set(false));
    set_timeout(SHOW_AGAIN_AT, move || show.set(true));
    panel(show, &AGAIN_EXITS, true, tally())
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
    set_timeout(HIDE_AT, move || show.set(false));
    set_timeout(DROP_AT, move || parent.set(false));
    when(parent, move || {
        panel(show, &DISPOSED_EXITS, true, text("card"))
    })
}

#[component]
pub fn Reduced() -> impl IntoElement {
    let show = signal(true);
    set_timeout(HIDE_AT, move || show.set(false));
    panel(show, &REDUCED_EXITS, true, text("card"))
}

#[component]
pub fn Keyframed() -> impl IntoElement {
    let show = signal(true);
    set_timeout(HIDE_AT, move || show.set(false));
    presence()
        .show(move || show.get())
        .on_exit_complete(|| {
            KEYFRAME_EXITS.fetch_add(1, Ordering::SeqCst);
        })
        .ending_style(|s| {
            s.animation(
                KeyframeAnimation::new(Keyframes::Ping)
                    .duration(300.0)
                    .iterations(1),
            )
        })
        .child(text("card"))
}

#[component]
pub fn Endless() -> impl IntoElement {
    let show = signal(true);
    set_timeout(HIDE_AT, move || show.set(false));
    presence()
        .show(move || show.get())
        .on_exit_complete(|| {
            ENDLESS_EXITS.fetch_add(1, Ordering::SeqCst);
        })
        .ending_style(|s| s.animate_spin())
        .child(text("card"))
}

fn opener(open: Signal<bool>) -> impl IntoElement {
    view()
        .test_id("open")
        .on_press(move || open.set(true))
        .child(text("open"))
}

fn faded(show: impl Fn() -> bool + 'static, appear: bool, id: &'static str) -> impl IntoElement {
    presence()
        .show(show)
        .appear(appear)
        .starting_style(|s| s.opacity(0.0))
        .child(view().test_id(id).child(text(id)))
}

#[component]
pub fn Entering() -> impl IntoElement {
    let open = signal(false);
    view()
        .child(opener(open))
        .child(faded(move || open.get(), false, "card"))
}

#[component]
pub fn Appearing() -> impl IntoElement {
    let open = signal(false);
    view().child(opener(open)).child(when(open, || {
        view()
            .child(faded(|| true, true, "appears"))
            .child(faded(|| true, false, "stays"))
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

fn opacity_is(app: &Headless, id: &str, expected: f32) -> Result<(), String> {
    let style = app.screen().view_style(&format!("id:{id}"))?;
    let actual = style
        .ok_or_else(|| format!("{id} is not on screen"))?
        .effective_opacity;
    if (actual - expected).abs() < f32::EPSILON {
        Ok(())
    } else {
        Err(format!(
            "opacity of {id}: expected {expected}, got {actual}"
        ))
    }
}

fn paused(root: Root) -> Result<Headless, String> {
    let mut app = engine(root)?;
    app.wait_for("id:open")?;
    app.pause_clock()?;
    Ok(app)
}

#[test]
fn a_child_enters_from_its_starting_style_on_the_first_frame() -> Result<(), String> {
    let mut app = paused(Root::of::<Entering>())?;
    app.press("id:open")?;
    opacity_is(&app, "card", 0.0)?;
    app.run_for(FRAME)?;
    opacity_is(&app, "card", 1.0)
}

#[test]
fn appear_animates_the_first_render() -> Result<(), String> {
    let mut app = paused(Root::of::<Appearing>())?;
    app.press("id:open")?;
    opacity_is(&app, "appears", 0.0)?;
    opacity_is(&app, "stays", 1.0)?;
    app.run_for(FRAME)?;
    opacity_is(&app, "appears", 1.0)
}

#[test]
fn reduced_motion_skips_the_entrance() -> Result<(), String> {
    let mut app = paused(Root::of::<Entering>())?;
    app.set_environment("reducedMotion", |e| e.reduce_motion = true)?;
    app.press("id:open")?;
    opacity_is(&app, "card", 1.0)
}

#[test]
fn reduced_motion_removes_the_child_at_once() -> Result<(), String> {
    let mut app = engine(Root::of::<Reduced>())?;
    app.wait_for("text:card")?;
    app.set_environment("reducedMotion", |e| e.reduce_motion = true)?;
    app.run_for(HIDE_AT + Duration::from_millis(100))?;
    if shown(&app, "text:card") {
        return Err("the card is still shown with reduced motion".to_owned());
    }
    count(&REDUCED_EXITS, 1, "exit reports")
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
    app.run_for(HIDE_AT + Duration::from_millis(100))?;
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
fn the_exit_waits_for_a_keyframe_animation_then_unmounts() -> Result<(), String> {
    let mut app = engine(Root::of::<Keyframed>())?;
    app.wait_for("text:card")?;
    app.run_for(HIDE_AT + Duration::from_millis(100))?;
    if !shown(&app, "text:card") {
        return Err("the card left before its 300 ms animation ended".to_owned());
    }
    count(
        &KEYFRAME_EXITS,
        0,
        "exit reports before the animation ended",
    )?;
    app.wait_for_gone("text:card", WAIT)?;
    count(&KEYFRAME_EXITS, 1, "exit reports once unmounted")
}

#[test]
fn an_exit_with_an_endless_animation_ends_at_once() -> Result<(), String> {
    let mut app = engine(Root::of::<Endless>())?;
    app.wait_for("text:card")?;
    app.run_for(HIDE_AT + Duration::from_millis(100))?;
    if shown(&app, "text:card") {
        return Err("a child with an endless animation is still shown".to_owned());
    }
    count(&ENDLESS_EXITS, 1, "exit reports")
}

#[test]
fn showing_again_during_the_exit_keeps_the_children_and_reports_nothing() -> Result<(), String> {
    let mut app = engine(Root::of::<Again>())?;
    app.wait_for("text:card")?;
    app.run_for(Duration::from_millis(1500))?;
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
    app.run_for(HIDE_AT + Duration::from_millis(100))?;
    if shown(&app, "text:card") {
        return Err("a child without a transition is still shown after its exit".to_owned());
    }
    count(&INSTANT_EXITS, 1, "exit reports")
}

#[test]
fn a_parent_disposed_during_the_exit_reports_nothing() -> Result<(), String> {
    let mut app = engine(Root::of::<Parented>())?;
    app.wait_for("text:card")?;
    app.run_for(DROP_AT + Duration::from_millis(100))?;
    if shown(&app, "text:card") {
        return Err("the child is still shown after its parent was disposed".to_owned());
    }
    app.run_for(Duration::from_secs(3))?;
    count(
        &DISPOSED_EXITS,
        0,
        "exit reports after the parent was disposed",
    )
}
