mod api;
mod app;
mod components;
mod icons;
mod models;
mod schema;

use app::App;
use leptos::prelude::*;

fn main() {
    console_error_panic_hook::set_once();
    mount_to_body(App);
}
