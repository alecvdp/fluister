#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod db;

use db::{Database, NewVideo, Video};
use std::sync::Mutex;
use tauri::State;
use tracing::info;
use tracing_subscriber::{fmt, layer::SubscriberExt, util::SubscriberInitExt, EnvFilter};
use tracing_appender::rolling::{RollingFileAppender, Rotation};

struct AppState {
    db: Database,
}

#[tauri::command]
fn get_all_videos(state: State<Mutex<AppState>>) -> Result<Vec<Video>, String> {
    let state = state.lock().map_err(|e| e.to_string())?;
    state.db.get_all_videos().map_err(|e| e.to_string())
}

#[tauri::command]
fn get_videos_by_category(category: String, state: State<Mutex<AppState>>) -> Result<Vec<Video>, String> {
    let state = state.lock().map_err(|e| e.to_string())?;
    state.db.get_videos_by_category(&category).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_video(id: String, state: State<Mutex<AppState>>) -> Result<Option<Video>, String> {
    let state = state.lock().map_err(|e| e.to_string())?;
    state.db.get_video(&id).map_err(|e| e.to_string())
}

#[allow(non_snake_case)]
#[tauri::command]
fn add_youtube_video(
    title: String,
    youtubeUrl: String,
    youtubeId: String,
    category: String,
    notes: Option<String>,
    state: State<Mutex<AppState>>,
) -> Result<Video, String> {
    let state = state.lock().map_err(|e| e.to_string())?;
    let video = NewVideo {
        title,
        source_type: "youtube".to_string(),
        youtube_url: Some(youtubeUrl),
        youtube_id: Some(youtubeId),
        local_path: None,
        category,
        notes,
    };
    state.db.add_video(&video).map_err(|e| e.to_string())
}

#[allow(non_snake_case)]
#[tauri::command]
fn add_local_video(
    title: String,
    localPath: String,
    category: String,
    notes: Option<String>,
    state: State<Mutex<AppState>>,
) -> Result<Video, String> {
    let state = state.lock().map_err(|e| e.to_string())?;
    let video = NewVideo {
        title,
        source_type: "local".to_string(),
        youtube_url: None,
        youtube_id: None,
        local_path: Some(localPath),
        category,
        notes,
    };
    state.db.add_video(&video).map_err(|e| e.to_string())
}

#[tauri::command]
fn update_video(
    id: String,
    title: String,
    category: String,
    notes: Option<String>,
    state: State<Mutex<AppState>>,
) -> Result<(), String> {
    let state = state.lock().map_err(|e| e.to_string())?;
    state.db.update_video(&id, &title, &category, notes.as_deref()).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_video(id: String, state: State<Mutex<AppState>>) -> Result<(), String> {
    let state = state.lock().map_err(|e| e.to_string())?;
    state.db.delete_video(&id).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_categories(state: State<Mutex<AppState>>) -> Result<Vec<String>, String> {
    let state = state.lock().map_err(|e| e.to_string())?;
    state.db.get_categories().map_err(|e| e.to_string())
}

fn setup_logging() {
    let log_dir = dirs::data_local_dir()
        .unwrap_or_else(|| std::path::PathBuf::from("."))
        .join("fluister")
        .join("logs");
    
    std::fs::create_dir_all(&log_dir).ok();
    
    let file_appender = RollingFileAppender::new(Rotation::DAILY, log_dir, "fluister.log");
    let (non_blocking, _guard) = tracing_appender::non_blocking(file_appender);
    
    let filter = EnvFilter::try_from_default_env()
        .unwrap_or_else(|_| EnvFilter::new("info"));
    
    tracing_subscriber::registry()
        .with(filter)
        .with(fmt::layer().with_writer(non_blocking))
        .init();
    
    info!("Fluister starting up...");
}

fn main() {
    setup_logging();
    
    // Initialize database
    let db = match Database::new() {
        Ok(db) => {
            info!("Database initialized successfully");
            db
        }
        Err(e) => {
            tracing::error!("Failed to initialize database: {}", e);
            panic!("Database initialization failed: {}", e);
        }
    };
    
    let app_state = AppState { db };
    
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .manage(Mutex::new(app_state))
        .invoke_handler(tauri::generate_handler![
            get_all_videos,
            get_videos_by_category,
            get_video,
            add_youtube_video,
            add_local_video,
            update_video,
            delete_video,
            get_categories
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
