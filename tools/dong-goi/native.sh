#!/usr/bin/env bash
# NT2 (30/11/2026): chạy Tauri CLI với MÔI TRƯỜNG đã dò sẵn (SDK / NDK / JDK) + cấu hình đã thay chỗ giữ tên miền.
#   npm run native -- dev                      # vỏ desktop (máy này THIẾU webkit2gtk-4.1 nên chỉ chạy được trên máy có)
#   npm run native:android:init                # dựng dự án Android lần đầu (native/gen/android)
#   npm run native:android                     # APK gỡ lỗi
# Thiếu công cụ nào thì DỪNG kèm lệnh cài, không để Gradle báo lỗi khó hiểu giữa đường.
set -euo pipefail
cd "$(dirname "$0")/../.."

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
if [ -z "${NDK_HOME:-}" ] && [ -d "$ANDROID_HOME/ndk" ]; then
  NDK_HOME="$(find "$ANDROID_HOME/ndk" -maxdepth 1 -mindepth 1 -type d | sort -V | tail -1)"
  export NDK_HOME
fi
# JDK phải có javac (gói openjdk-*-jre KHÔNG có) - mặc định bản Temurin ghim ở tools/kiem-tra/cong-cu.json.
if [ -z "${JAVA_HOME:-}" ] || [ ! -x "${JAVA_HOME:-}/bin/javac" ]; then
  for c in "$HOME/tools/jdk-21" /usr/lib/jvm/java-21-openjdk-amd64 /usr/lib/jvm/default-java; do
    if [ -x "$c/bin/javac" ]; then export JAVA_HOME="$c"; break; fi
  done
fi

thieu=0
canAndroid=0
case "${1:-}" in android|init) canAndroid=1 ;; esac
[ "${1:-}" = android ] && canAndroid=1
if [ "$canAndroid" = 1 ]; then
  [ -d "$ANDROID_HOME/platform-tools" ] || { echo "✗ Thiếu Android SDK ở $ANDROID_HOME - cài cmdline-tools rồi: sdkmanager 'platform-tools' 'platforms;android-35' 'build-tools;35.0.0'" >&2; thieu=1; }
  [ -n "${NDK_HOME:-}" ] || { echo "✗ Thiếu NDK - cài: sdkmanager 'ndk;27.3.13750724' (xem tools/kiem-tra/cong-cu.json)" >&2; thieu=1; }
  [ -x "${JAVA_HOME:-}/bin/javac" ] || { echo "✗ Thiếu JDK có javac - tải bản Temurin ghim trong tools/kiem-tra/cong-cu.json vào ~/tools/jdk-21" >&2; thieu=1; }
fi
[ "$thieu" = 0 ] || exit 1

# Kiểm cấu hình TRƯỚC (CSP thiếu wasm-unsafe-eval = vỏ trắng màn; tên miền lạ = lệch một nguồn).
node tools/dong-goi/cau-hinh-tauri.mjs > /dev/null
cd native
exec npx tauri "$@"
