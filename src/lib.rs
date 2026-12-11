use std::time::Duration;

use nsh_core::{element::Style, prelude::*};

const FIRST_FRAME: Duration = Duration::from_millis(50);
const EXIT_CAP: Duration = Duration::from_secs(2);

#[derive(Debug, Clone, PartialEq, Event)]
pub enum PresenceEvent {
    ExitComplete,
}

#[derive(Debug, Clone, PartialEq, Props)]
pub struct PresenceProps {
    pub show: Prop<bool>,
    #[prop(default)]
    pub style: Prop<Style>,
    #[prop(default)]
    pub starting_style: Prop<Style>,
    #[prop(default)]
    pub ending_style: Prop<Style>,
    #[prop(default)]
    pub appear: Prop<bool>,
    pub children: Prop<Children>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Phase {
    Starting,
    Open,
    Ending,
}

#[component]
pub fn Presence(props: PresenceProps, cx: Scope<PresenceEvent>) -> impl IntoElement {
    let PresenceProps {
        show,
        style,
        starting_style,
        ending_style,
        appear,
        children,
    } = props;
    let wrapper = element_ref();
    let mounted = signal(false);
    let phase = signal(Phase::Open);
    let generation = stored(0_u64);
    let first = stored(true);

    let begin = move |open: bool| {
        let is_first = first.replace(false);
        if open {
            if mounted.get_untracked() {
                if phase.get_untracked() == Phase::Ending {
                    next_change(generation);
                    phase.set(Phase::Open);
                }
                return;
            }
            let change = next_change(generation);
            let enters = !reduce_motion()
                && (!is_first || appear.get())
                && starting_style.get() != Style::default();
            phase.set(if enters { Phase::Starting } else { Phase::Open });
            mounted.set(true);
            if enters {
                let enter = move || {
                    if generation.get() == change && phase.get_untracked() == Phase::Starting {
                        phase.set(Phase::Open);
                    }
                };
                request_animation_frame(move |_| enter());
                set_timeout(FIRST_FRAME, enter);
            }
        } else if mounted.get_untracked() && phase.get_untracked() != Phase::Ending {
            let change = next_change(generation);
            if reduce_motion() || ending_style.get() == Style::default() {
                mounted.set(false);
                phase.set(Phase::Open);
                cx.emit(PresenceEvent::ExitComplete);
                return;
            }
            phase.set(Phase::Ending);
            let finish = move || {
                if generation.get() == change && phase.get_untracked() == Phase::Ending {
                    mounted.set(false);
                    phase.set(Phase::Open);
                    cx.emit(PresenceEvent::ExitComplete);
                }
            };
            spawn(async move {
                let time = wrapper.transition_time().await.min(EXIT_CAP);
                if !time.is_zero() {
                    timer(time).await;
                }
                finish();
            });
            set_timeout(EXIT_CAP, finish);
        }
    };

    effect(move || {
        let open = show.get();
        untracked(|| begin(open));
    });

    let look = move || {
        let own = style.get();
        match phase.get() {
            Phase::Starting => own.then(&starting_style.get()),
            Phase::Open => own,
            Phase::Ending => own.then(&ending_style.get()),
        }
    };

    when(mounted, move || {
        view()
            .element_ref(&wrapper)
            .state_inline_style(look)
            .child(children)
    })
}

fn next_change(generation: Stored<u64>) -> u64 {
    let next = generation.get().wrapping_add(1);
    generation.replace(next);
    next
}

#[native_module("nsh-presence/native")]
fn native(registry: &mut Registry) {
    registry.register::<Presence>();
}
