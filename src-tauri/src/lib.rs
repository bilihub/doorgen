// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
use std::process::Stdio;
use tokio::io::AsyncWriteExt;
use tokio::process::Command;

#[tauri::command]
async fn import_json(path: String) -> Result<String, String> {
    // 尝试读取指定路径的文件内容为字符串
    // 如果发生错误，将其转换为前端能接收的 String 类型
    std::fs::read_to_string(&path).map_err(|err| err.to_string())
}

#[tauri::command]
async fn export_json(path: String, json_string: String) -> Result<(), String> {
    let _ = std::fs::write(&path, &json_string.as_bytes()).map_err(|err| err.to_string());
    Ok(())
}

#[tauri::command]
// 1. 函数签名加上 async 关键字
async fn generate_code(data: String) -> Result<(), String> {
    let mut child = Command::new("python")
        .arg("../script/main.py")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()
        // 建议在这里处理潜在的 spawn 错误，避免程序直接 panic
        .map_err(|e| format!("启动 Python 进程失败: {}", e))?;

    // 2. 使用 if let 作用域来获取并写入 stdin
    if let Some(mut stdin) = child.stdin.take() {
        // 注意这里的 .await
        stdin
            .write_all(data.as_bytes())
            .await
            .map_err(|e| format!("写入数据失败: {}", e))?;
        // 当代码执行离开这个 if let 块时，stdin 会自动被 drop，从而向 Python 发送 EOF
    }

    // 3. 异步等待子进程结束（不会阻塞 Tauri 界面）
    let output = child
        .wait_with_output()
        .await
        .map_err(|e| format!("等待子进程失败: {}", e))?;

    let out_str = String::from_utf8(output.stdout).unwrap_or_default();

    println!("{}", &out_str);

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            export_json,
            generate_code,
            import_json
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
