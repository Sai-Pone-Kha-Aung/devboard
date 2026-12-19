use serde::Serialize;
use std::fs;
use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{ipc::Response, AppHandle, Manager};

const MAX_PDF_BYTES: usize = 50 * 1024 * 1024; // 50 MB
const MAX_PDF_PAGES: u32 = 300;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PdfImportResult {
  pub asset_id: String,
  pub page_count: u32,
}

#[cfg(target_os = "macos")]
mod macos_pdfkit {
  use std::ffi::CString;
  use std::os::raw::c_char;
  use std::path::Path;

  extern "C" {
    fn devboard_pdf_page_count(path: *const c_char) -> i32;
    fn devboard_pdf_render_page_png(
      path: *const c_char,
      page_index: u32,
      max_w: u32,
      max_h: u32,
      out_buf: *mut *mut u8,
      out_len: *mut usize,
    ) -> i32;
    fn devboard_pdf_free_buffer(buf: *mut u8);
  }

  pub fn get_page_count(path: &Path) -> Result<u32, String> {
    let path_str = path.to_str().ok_or("Invalid PDF file path")?;
    let c_path = CString::new(path_str).map_err(|_| "Invalid PDF file path")?;
    let count = unsafe { devboard_pdf_page_count(c_path.as_ptr()) };
    if count == -2 {
      return Err("Password-protected PDFs are not supported".to_string());
    }
    if count <= 0 {
      return Err("Could not read PDF document".to_string());
    }
    Ok(count as u32)
  }

  pub fn render_page_png(
    path: &Path,
    page_index: u32,
    max_width: u32,
    max_height: u32,
  ) -> Result<Vec<u8>, String> {
    let path_str = path.to_str().ok_or("Invalid PDF file path")?;
    let c_path = CString::new(path_str).map_err(|_| "Invalid PDF file path")?;
    let mut buf_ptr: *mut u8 = std::ptr::null_mut();
    let mut buf_len: usize = 0;

    let status = unsafe {
      devboard_pdf_render_page_png(
        c_path.as_ptr(),
        page_index,
        max_width,
        max_height,
        &mut buf_ptr,
        &mut buf_len,
      )
    };

    if status != 0 || buf_ptr.is_null() || buf_len == 0 {
      if !buf_ptr.is_null() {
        unsafe { devboard_pdf_free_buffer(buf_ptr) };
      }
      return Err(format!("Failed to render PDF slide (code {})", status));
    }

    let bytes = unsafe { std::slice::from_raw_parts(buf_ptr, buf_len).to_vec() };
    unsafe { devboard_pdf_free_buffer(buf_ptr) };
    Ok(bytes)
  }
}

fn is_valid_asset_id(asset_id: &str) -> bool {
  let len = asset_id.len();
  (8..=64).contains(&len)
    && asset_id
      .bytes()
      .all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_')
}

fn pdf_assets_dir(app: &AppHandle) -> Result<PathBuf, String> {
  let base = app
    .path()
    .app_data_dir()
    .map_err(|e| format!("Could not resolve app data directory: {}", e))?;
  let dir = base.join("pdf_assets");
  fs::create_dir_all(&dir)
    .map_err(|e| format!("Could not create PDF storage directory: {}", e))?;
  Ok(dir)
}

fn resolve_asset_path(app: &AppHandle, asset_id: &str) -> Result<PathBuf, String> {
  if !is_valid_asset_id(asset_id) {
    return Err("Invalid PDF asset identifier".to_string());
  }
  Ok(pdf_assets_dir(app)?.join(format!("{}.pdf", asset_id)))
}

fn generate_asset_id() -> String {
  let now = SystemTime::now()
    .duration_since(UNIX_EPOCH)
    .map(|d| d.as_nanos())
    .unwrap_or(0);
  let pid = std::process::id();
  format!("pdf-{:x}-{:x}", now, pid)
}

#[tauri::command]
pub fn pdf_import_bytes(
  app: AppHandle,
  bytes: Vec<u8>,
  preferred_asset_id: Option<String>,
) -> Result<PdfImportResult, String> {
  if bytes.is_empty() {
    return Err("PDF file is empty".to_string());
  }
  if bytes.len() > MAX_PDF_BYTES {
    return Err("PDF exceeds the 50 MB size limit".to_string());
  }
  if bytes.len() < 5 || &bytes[..5] != b"%PDF-" {
    return Err("File is not a valid PDF document".to_string());
  }

  let asset_id = match preferred_asset_id {
    Some(id) if is_valid_asset_id(&id) => id,
    _ => generate_asset_id(),
  };

  let dest_path = resolve_asset_path(&app, &asset_id)?;
  fs::write(&dest_path, &bytes)
    .map_err(|e| format!("Failed to store PDF asset: {}", e))?;

  #[cfg(target_os = "macos")]
  let page_count = match macos_pdfkit::get_page_count(&dest_path) {
    Ok(count) => count,
    Err(err) => {
      let _ = fs::remove_file(&dest_path);
      return Err(err);
    }
  };

  #[cfg(not(target_os = "macos"))]
  let page_count: u32 = {
    let _ = fs::remove_file(&dest_path);
    return Err("Native PDF rendering is currently supported on macOS only".to_string());
  };

  if page_count > MAX_PDF_PAGES {
    let _ = fs::remove_file(&dest_path);
    return Err(format!("PDF exceeds the {} page limit", MAX_PDF_PAGES));
  }

  Ok(PdfImportResult {
    asset_id,
    page_count,
  })
}

#[tauri::command]
pub fn pdf_render_page(
  app: AppHandle,
  asset_id: String,
  page_index: u32,
  max_width: u32,
  max_height: u32,
) -> Result<Response, String> {
  let path = resolve_asset_path(&app, &asset_id)?;
  if !path.exists() {
    return Err("PDF asset not found on disk".to_string());
  }

  #[cfg(target_os = "macos")]
  {
    let png = macos_pdfkit::render_page_png(&path, page_index, max_width, max_height)?;
    Ok(Response::new(png))
  }

  #[cfg(not(target_os = "macos"))]
  {
    let _ = (page_index, max_width, max_height);
    Err("Native PDF rendering is currently supported on macOS only".to_string())
  }
}

#[tauri::command]
pub fn pdf_delete_asset(app: AppHandle, asset_id: String) -> Result<(), String> {
  let path = resolve_asset_path(&app, &asset_id)?;
  if path.exists() {
    fs::remove_file(&path)
      .map_err(|e| format!("Failed to delete PDF asset: {}", e))?;
  }
  Ok(())
}

#[tauri::command]
pub fn pdf_read_asset(app: AppHandle, asset_id: String) -> Result<Response, String> {
  let path = resolve_asset_path(&app, &asset_id)?;
  let bytes = fs::read(&path)
    .map_err(|e| format!("Failed to read PDF asset: {}", e))?;
  Ok(Response::new(bytes))
}
