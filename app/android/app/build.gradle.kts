plugins {
    id("com.android.application")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

android {
    namespace = "com.tsumind.nuicam3d"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        // Định danh chốt theo NAMING_CONVENTION.md (com.tsumind.<slug không gạch>); không đổi sau khi phát hành.
        applicationId = "com.tsumind.nuicam3d"
        // ADR-0002 game-kit mục 3.3: Android 7.0 trở lên.
        minSdk = 24
        targetSdk = flutter.targetSdkVersion
        // Uses the version code from pubspec.yaml. When using split APKs, 1000 * ABI_VERSION
        // is added automatically by Flutter. (https://developer.android.com/studio/build/configure-apk-splits#configure-APK-versions)
        // You can force using the value of versionCode by specifying the `-P force-version-code-ignoring-abi=true`
        // flag during build.
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    // Bản web của trò chơi, dựng bằng `npm run build:app` ở gốc repo, nằm ở `web/` trong assets của APK.
    sourceSets.getByName("main").assets.srcDir("../../goi-web")

    buildTypes {
        release {
            // Ký debug để `flutter run --release` chạy được trên máy phát triển. Bản phát hành được ký LẠI bằng khoá thật
            // trong Environment do chủ dự án duyệt tay (ADR-0022 2.2.1 bộ quy ước); agent không giữ khoá ký.
            signingConfig = signingConfigs.getByName("debug")

            // Mỗi APK phải dưới 25 MiB (trần một tệp của Cloudflare Pages): cắt mã và tài nguyên không dùng tới.
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}

// Thiếu bản web thì APK vẫn dựng và cài được nhưng bấm Chơi chỉ ra màn trống: chặn ngay lúc dựng.
tasks.named("preBuild") {
    val trang = file("../../goi-web/web/index.html")
    doFirst { check(trang.exists()) { "Chưa có bản web: chạy `npm ci && npm run build:app` ở gốc repo trước." } }
}
