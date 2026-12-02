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

# NT3: với lệnh BUILD, script này tự lo CẢ chuỗi (dist -> gói mã hóa -> biên dịch) nên `tauri.conf.json` KHÔNG khai
# `beforeBuildCommand`: nếu Tauri tự chạy `npm run build` thì nó dựng lại `dist/models` + `dist/data` SAU khi đã đóng gói
# và xóa, thế là bộ cài lại có tài nguyên nằm rõ.
la_build=0
for x in "$@"; do [ "$x" = build ] && la_build=1; done
if [ "$la_build" = 1 ]; then
  echo "[1/4] npm run build (dist)"
  npm run build
  # Làm trên THƯ MỤC DÀN RIÊNG `dist-native/`: lệnh native KHÔNG được sửa `dist/` của bản web, kẻo ai deploy web ngay sau đó
  # mà không build lại thì bản phát hành THIẾU models / data.
  rm -rf dist-native
  cp -r dist dist-native
  # NT4: TEXTURE NÉN KTX2 CHỈ CHO BẢN NATIVE. Chạy lại đúng pipeline tài nguyên của repo (`tools/tai-nguyen/dung.mjs`) với
  # TN_KTX2=1 và đầu ra là `dist-native/models` - `public/models` của bản web KHÔNG đụng tới (web vẫn WebP, mục 1 kế hoạch).
  # Ba điều kiện, thiếu bất kỳ cái nào thì GIỮ ảnh WebP và nói rõ vì sao, không im lặng:
  echo "[2/4] texture KTX2 cho bản native"
  ktx2=1
  node tools/dong-goi/kiem-basis.mjs --im || { echo "  - BỎ QUA: cổng kiem-basis.mjs chưa đạt (chạy không --im để xem)"; ktx2=0; }
  BASISU_TIM="${BASISU:-}"
  if [ -z "$BASISU_TIM" ]; then
    for c in "$HOME/tools/basisu/usr/bin/basisu" /usr/bin/basisu; do [ -x "$c" ] && BASISU_TIM="$c" && break; done
  fi
  [ -n "$BASISU_TIM" ] || { echo "  - BỎ QUA: thiếu bộ mã hóa basisu (đặt BASISU=<đường dẫn>, xem tools/tai-nguyen/dung.mjs)"; ktx2=0; }
  [ -d "${TN_GOC:-tai-nguyen-goc/models}" ] || { echo "  - BỎ QUA: thiếu mô hình thô ${TN_GOC:-tai-nguyen-goc/models} (npm run mo-hinh)"; ktx2=0; }
  if [ "$ktx2" = 1 ]; then
    TN_KTX2=1 BASISU="$BASISU_TIM" TN_RA="$PWD/dist-native/models" node tools/tai-nguyen/dung.mjs
  else
    echo "  -> bản native lần này dùng ảnh WebP như bản web (vẫn chạy, chỉ là VRAM / thời gian nạp chưa được lợi)."
  fi
  echo "[3/4] đóng gói tài nguyên mã hóa -> dist-native/tn.pak"
  # Bí mật build 32 byte, SINH MỖI LƯỢT: nhúng vào nhị phân lúc biên dịch và truyền y nguyên cho bộ đóng gói.
  TN_PAK_BAM="$(head -c 32 /dev/urandom | od -An -tx1 | tr -d " \n")"
  export TN_PAK_BAM
  bao="$(cd native && cargo run -q -p tn-pak --bin dong-goi -- \
      --ra ../dist-native/tn.pak --goc ../dist-native --vao models --vao data --bam "$TN_PAK_BAM")" || exit 1
  echo "$bao"
  TN_PAK_GOC="$(printf '%s' "$bao" | sed -n 's/.*gốc Merkle: \([0-9a-f]\{64\}\).*/\1/p')"
  [ -n "$TN_PAK_GOC" ] || { echo "✗ Không đọc được gốc Merkle từ bộ đóng gói." >&2; exit 1; }
  export TN_PAK_GOC
  # Tài nguyên nặng giờ nằm TRONG gói -> bỏ bản rõ khỏi thư mục dàn để Tauri không nhúng hai lần.
  rm -rf dist-native/models dist-native/data
  echo "[4/4] biên dịch vỏ (gốc Merkle ${TN_PAK_GOC:0:16}...)"
fi

cd native
exec npx tauri "$@"
