use std::time::SystemTime;

use nsh_engine::{Clock, EngineConfig, Root};
use nsh_testing::{Headless, WAIT};

#[test]
fn the_card_shows_and_leaves_with_the_toggle() -> Result<(), String> {
    let config = EngineConfig {
        clock: Clock::manual(SystemTime::UNIX_EPOCH),
        ..EngineConfig::new(Root::of::<rust_app::App>())
    };
    let mut app = Headless::start(config).map_err(|e| format!("the engine did not start: {e}"))?;
    app.wait_for("id:toggle")?;
    app.press("id:toggle")?;
    app.wait_for("text:Card")?;
    app.press("id:toggle")?;
    app.wait_for_gone("text:Card", WAIT)
}
