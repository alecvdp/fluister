use rusqlite::{Connection, Result as SqliteResult, params};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::sync::Mutex;
use tracing::info;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Video {
    pub id: String,
    pub title: String,
    pub source_type: String,      // "youtube" or "local"
    pub youtube_url: Option<String>,
    pub youtube_id: Option<String>,
    pub local_path: Option<String>,
    pub category: String,
    pub notes: Option<String>,
    pub thumbnail_path: Option<String>,
    pub duration: Option<i64>,
    pub added_at: String,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct NewVideo {
    pub title: String,
    pub source_type: String,
    pub youtube_url: Option<String>,
    pub youtube_id: Option<String>,
    pub local_path: Option<String>,
    pub category: String,
    pub notes: Option<String>,
}

pub struct Database {
    conn: Mutex<Connection>,
}

impl Database {
    pub fn new() -> SqliteResult<Self> {
        let db_path = get_db_path();
        
        // Ensure directory exists
        if let Some(parent) = db_path.parent() {
            std::fs::create_dir_all(parent).ok();
        }
        
        info!("Opening database at: {:?}", db_path);
        let conn = Connection::open(&db_path)?;
        
        // Enable foreign keys and WAL mode
        conn.execute_batch(
            "PRAGMA foreign_keys = ON;
             PRAGMA journal_mode = WAL;"
        )?;
        
        let db = Database {
            conn: Mutex::new(conn),
        };
        
        db.init_tables()?;
        
        Ok(db)
    }
    
    fn init_tables(&self) -> SqliteResult<()> {
        let conn = self.conn.lock().unwrap();
        
        conn.execute(
            "CREATE TABLE IF NOT EXISTS videos (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                source_type TEXT NOT NULL CHECK(source_type IN ('youtube', 'local')),
                youtube_url TEXT,
                youtube_id TEXT,
                local_path TEXT,
                category TEXT NOT NULL DEFAULT 'other',
                notes TEXT,
                thumbnail_path TEXT,
                duration INTEGER,
                added_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )",
            [],
        )?;
        
        info!("Database tables initialized");
        Ok(())
    }
    
    pub fn get_all_videos(&self) -> SqliteResult<Vec<Video>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, title, source_type, youtube_url, youtube_id, local_path, 
                    category, notes, thumbnail_path, duration, added_at, updated_at
             FROM videos 
             ORDER BY added_at DESC"
        )?;
        
        let videos = stmt.query_map([], |row| {
            Ok(Video {
                id: row.get(0)?,
                title: row.get(1)?,
                source_type: row.get(2)?,
                youtube_url: row.get(3)?,
                youtube_id: row.get(4)?,
                local_path: row.get(5)?,
                category: row.get(6)?,
                notes: row.get(7)?,
                thumbnail_path: row.get(8)?,
                duration: row.get(9)?,
                added_at: row.get(10)?,
                updated_at: row.get(11)?,
            })
        })?;
        
        let result: Vec<Video> = videos.filter_map(|v| v.ok()).collect();
        Ok(result)
    }
    
    pub fn get_videos_by_category(&self, category: &str) -> SqliteResult<Vec<Video>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, title, source_type, youtube_url, youtube_id, local_path, 
                    category, notes, thumbnail_path, duration, added_at, updated_at
             FROM videos 
             WHERE category = ?1
             ORDER BY added_at DESC"
        )?;
        
        let videos = stmt.query_map([category], |row| {
            Ok(Video {
                id: row.get(0)?,
                title: row.get(1)?,
                source_type: row.get(2)?,
                youtube_url: row.get(3)?,
                youtube_id: row.get(4)?,
                local_path: row.get(5)?,
                category: row.get(6)?,
                notes: row.get(7)?,
                thumbnail_path: row.get(8)?,
                duration: row.get(9)?,
                added_at: row.get(10)?,
                updated_at: row.get(11)?,
            })
        })?;
        
        let result: Vec<Video> = videos.filter_map(|v| v.ok()).collect();
        Ok(result)
    }
    
    pub fn get_video(&self, id: &str) -> SqliteResult<Option<Video>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, title, source_type, youtube_url, youtube_id, local_path, 
                    category, notes, thumbnail_path, duration, added_at, updated_at
             FROM videos 
             WHERE id = ?1"
        )?;
        
        let mut rows = stmt.query([id])?;
        
        if let Some(row) = rows.next()? {
            Ok(Some(Video {
                id: row.get(0)?,
                title: row.get(1)?,
                source_type: row.get(2)?,
                youtube_url: row.get(3)?,
                youtube_id: row.get(4)?,
                local_path: row.get(5)?,
                category: row.get(6)?,
                notes: row.get(7)?,
                thumbnail_path: row.get(8)?,
                duration: row.get(9)?,
                added_at: row.get(10)?,
                updated_at: row.get(11)?,
            }))
        } else {
            Ok(None)
        }
    }
    
    pub fn add_video(&self, video: &NewVideo) -> SqliteResult<Video> {
        let conn = self.conn.lock().unwrap();
        let id = uuid::Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();
        
        conn.execute(
            "INSERT INTO videos (id, title, source_type, youtube_url, youtube_id, 
                                 local_path, category, notes, added_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            params![
                id,
                video.title,
                video.source_type,
                video.youtube_url,
                video.youtube_id,
                video.local_path,
                video.category,
                video.notes,
                now,
                now
            ],
        )?;
        
        info!("Added video: {} ({})", video.title, id);
        
        Ok(Video {
            id,
            title: video.title.clone(),
            source_type: video.source_type.clone(),
            youtube_url: video.youtube_url.clone(),
            youtube_id: video.youtube_id.clone(),
            local_path: video.local_path.clone(),
            category: video.category.clone(),
            notes: video.notes.clone(),
            thumbnail_path: None,
            duration: None,
            added_at: now.clone(),
            updated_at: now,
        })
    }
    
    pub fn update_video(&self, id: &str, title: &str, category: &str, notes: Option<&str>) -> SqliteResult<()> {
        let conn = self.conn.lock().unwrap();
        let now = chrono::Utc::now().to_rfc3339();
        
        conn.execute(
            "UPDATE videos SET title = ?1, category = ?2, notes = ?3, updated_at = ?4 WHERE id = ?5",
            params![title, category, notes, now, id],
        )?;
        
        info!("Updated video: {}", id);
        Ok(())
    }
    
    pub fn delete_video(&self, id: &str) -> SqliteResult<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute("DELETE FROM videos WHERE id = ?1", [id])?;
        info!("Deleted video: {}", id);
        Ok(())
    }
    
    pub fn get_categories(&self) -> SqliteResult<Vec<String>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT DISTINCT category FROM videos ORDER BY category"
        )?;
        
        let categories = stmt.query_map([], |row| {
            Ok(row.get::<_, String>(0)?)
        })?;
        
        let result: Vec<String> = categories.filter_map(|c| c.ok()).collect();
        Ok(result)
    }
}

fn get_db_path() -> PathBuf {
    let data_dir = dirs::data_local_dir()
        .unwrap_or_else(|| PathBuf::from("."));
    data_dir.join("fluister").join("fluister.db")
}

#[allow(dead_code)]
pub fn get_videos_dir() -> PathBuf {
    let data_dir = dirs::data_local_dir()
        .unwrap_or_else(|| PathBuf::from("."));
    data_dir.join("fluister").join("videos")
}

#[allow(dead_code)]
pub fn get_thumbnails_dir() -> PathBuf {
    let data_dir = dirs::data_local_dir()
        .unwrap_or_else(|| PathBuf::from("."));
    data_dir.join("fluister").join("thumbnails")
}
