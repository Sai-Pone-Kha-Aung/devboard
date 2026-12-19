fn main() {
  #[cfg(target_os = "macos")]
  {
    println!("cargo:rerun-if-changed=native/pdfkit_bridge.m");
    cc::Build::new()
      .file("native/pdfkit_bridge.m")
      .flag("-fobjc-arc")
      .compile("devboard_pdfkit_bridge");
    println!("cargo:rustc-link-lib=framework=PDFKit");
    println!("cargo:rustc-link-lib=framework=CoreGraphics");
    println!("cargo:rustc-link-lib=framework=ImageIO");
    println!("cargo:rustc-link-lib=framework=Foundation");
  }

  tauri_build::build()
}
