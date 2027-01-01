package com.tsumind.nuicam3d

import android.content.ComponentCallbacks2
import android.os.Build
import android.window.OnBackInvokedCallback
import android.window.OnBackInvokedDispatcher
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

/**
 * Màn chính, cài đặt và cổng cập nhật là Flutter; trò chơi 3D là một WebView gốc đặt ĐÈ lên khung Flutter khi chơi. Không dùng
 * PlatformView: WebGL phải qua thêm một lớp ghép hình, tốn đúng phần đồ hoạ mà điện thoại yếu đang thiếu.
 */
class MainActivity : FlutterActivity() {
    private var troChoi: TroChoiWeb? = null
    private var kenh: MethodChannel? = null
    private var phimLui: Any? = null

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        kenh = MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "nuicam3d/tro-choi").also { k ->
            k.setMethodCallHandler { goi, tra ->
                when (goi.method) {
                    "mo" -> tra.success(mo())
                    "dong" -> { dong(); tra.success(null) }
                    "xoaDuLieu" -> { TroChoiWeb.xoaDuLieu(); tra.success(null) }
                    else -> tra.notImplemented()
                }
            }
        }
    }

    /** Trả về null khi mở được, ngược lại là mã lý do cho Flutter hiện chữ. */
    private fun mo(): String? {
        if (troChoi != null) return null
        if (!TroChoiWeb.duMoi()) return "webview-cu"
        val t = try {
            TroChoiWeb(this) { lyDo -> dong(); kenh?.invokeMethod("daThoat", lyDo) }
        } catch (_: Exception) {
            return "webview-thieu" // Máy đang cập nhật hoặc đã tắt Android System WebView.
        }
        troChoi = t
        t.mo()
        // Android 13 trở lên không còn gọi onBackPressed khi app bật cử chỉ lùi mới.
        if (Build.VERSION.SDK_INT >= 33) {
            val c = OnBackInvokedCallback { troChoi?.quayLai() }
            onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_OVERLAY, c)
            phimLui = c
        }
        return null
    }

    private fun dong() {
        if (Build.VERSION.SDK_INT >= 33) {
            (phimLui as? OnBackInvokedCallback)?.let { onBackInvokedDispatcher.unregisterOnBackInvokedCallback(it) }
        }
        phimLui = null
        troChoi?.dong()
        troChoi = null
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        val t = troChoi
        @Suppress("DEPRECATION")
        if (t != null) t.quayLai() else super.onBackPressed()
    }

    override fun onPause() {
        troChoi?.tam()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        troChoi?.tiep()
    }

    /** Chỉ các mức báo khi app ĐANG chạy; bị ẩn (mức 20 trở lên) thì trò chơi đã tạm dừng, không cần hạ đồ hoạ. */
    @Suppress("DEPRECATION")
    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        if (level in ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW..ComponentCallbacks2.TRIM_MEMORY_RUNNING_CRITICAL) troChoi?.itNho()
    }

    override fun onDestroy() {
        dong()
        super.onDestroy()
    }
}
