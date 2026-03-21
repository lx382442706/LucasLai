# 清理 Android 原生与 Metro 缓存后重建（Windows / PowerShell）
# 用法：在 JTraveller 目录执行 .\scripts\clean-android-build.ps1
# 要求：已安装 Android SDK，且 Metro 已停止

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "==> gradlew clean" -ForegroundColor Cyan
Push-Location android
& .\gradlew.bat clean
Pop-Location

Write-Host "==> 删除 android\app\build" -ForegroundColor Cyan
$buildDir = Join-Path $root "android\app\build"
if (Test-Path $buildDir) {
  Remove-Item -Recurse -Force $buildDir
}

Write-Host "==> 完成。请手动：" -ForegroundColor Green
Write-Host "  1) npx expo start --clear   （或另开终端）"
Write-Host "  2) npx expo run:android"
Write-Host ""
Write-Host "注意：若用 Expo Go 扫码，客户端固定为新架构/Bridgeless，含原生模块时请用 npx expo run:android 开发构建。" -ForegroundColor Yellow
