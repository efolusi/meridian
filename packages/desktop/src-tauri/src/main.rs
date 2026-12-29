// The Meridian desktop shell. The window serves web-dist/ (built by scripts/build.mjs) and nothing else.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

/// The page calls this once its first frame is drawn, with what it rendered (web/main.jsx, reportReady).
/// With MERIDIAN_DESKTOP_SELFTEST=1 the shell prints the report and quits: scripts/selftest.mjs reads it.
#[tauri::command]
fn shell_ready(app: tauri::AppHandle, report: String) {
    if std::env::var("MERIDIAN_DESKTOP_SELFTEST").as_deref() == Ok("1") {
        // Bounded: the report is a few booleans; anything longer is not ours.
        let report: String = report.chars().filter(|c| !c.is_control()).take(512).collect();
        println!("meridian-desktop-selftest {report}");
        app.exit(0);
    }
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![shell_ready])
        .run(tauri::generate_context!())
        .expect("the Meridian desktop shell could not start");
}
