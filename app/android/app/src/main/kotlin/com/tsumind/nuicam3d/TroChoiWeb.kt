package com.tsumind.nuicam3d

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.graphics.Color
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebStorage
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import java.io.ByteArrayInputStream
import java.io.File
import java.io.IOException
import kotlin.concurrent.thread

/**
 * Trò chơi (bản web dựng bằng `npm run build:app`) chạy trong WebView, đọc MỌI tệp từ assets của APK ở một gốc https nội bộ.
 * Không yêu cầu nào ra mạng: tệp thiếu là 404 tại chỗ, gốc khác bị chặn, CSP khoá thêm một lớp (cùng chuỗi với tools/thu/app-web.mjs).
 */
@SuppressLint("SetJavaScriptEnabled")
class TroChoiWeb(private val man: Activity, private val khiThoat: (String) -> Unit) {
    private var web: WebView? = WebView(man).apply {
        setBackgroundColor(Color.rgb(15, 23, 42))
        keepScreenOn = true
        overScrollMode = View.OVER_SCROLL_NEVER
        isVerticalScrollBarEnabled = false
        isHorizontalScrollBarEnabled = false
        settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true // Cài đặt và tiến độ của người chơi nằm trong localStorage.
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            allowContentAccess = false
            setGeolocationEnabled(false)
            setSupportMultipleWindows(false)
            setSupportZoom(false)
            textZoom = 100
        }
        webViewClient = Khach()
        addJavascriptInterface(Cau(), "TsuApp")
    }

    fun mo() {
        val w = web ?: return
        // Soi bằng chrome://inspect chỉ ở bản debug.
        WebView.setWebContentsDebuggingEnabled(man.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0)
        val day = ViewGroup.LayoutParams.MATCH_PARENT
        man.addContentView(w, ViewGroup.LayoutParams(day, day))
        w.requestFocus()
        w.loadUrl(if (moNhe) "$GOC/?nhe=1" else "$GOC/")
        moNhe = false
    }

    /** Trang chưa nạp xong thì chưa có hàm xử lý phím: thoát luôn ra màn chính. */
    fun quayLai() {
        web?.evaluateJavascript("window.__tsuQuayLai ? (window.__tsuQuayLai(), 1) : 0") { r ->
            if (r != "1" && web != null) khiThoat("nguoi-choi")
        }
    }

    /** Máy sắp hết bộ nhớ: trò chơi hạ một mức đồ hoạ trước khi hệ điều hành giết tiến trình vẽ. */
    fun itNho() { web?.evaluateJavascript("window.__tsuItNho && window.__tsuItNho()", null) }

    fun tam() { web?.onPause() }

    fun tiep() { web?.apply { onResume(); requestFocus() } }

    fun dong() {
        val w = web ?: return
        web = null
        (w.parent as? ViewGroup)?.removeView(w)
        w.removeJavascriptInterface("TsuApp")
        w.destroy()
    }

    /** Gọi từ JavaScript, chạy ở luồng riêng của WebView. */
    private inner class Cau {
        @JavascriptInterface
        fun thoat() { man.runOnUiThread { if (web != null) khiThoat("nguoi-choi") } }

        /** Lỗi trong trò chơi chỉ ghi vào nhật ký của máy (adb logcat -s NuiCam3D), không gửi đi đâu. */
        @JavascriptInterface
        fun ghiLoi(chu: String) { Log.e("NuiCam3D", chu.take(3900)) }

        @JavascriptInterface
        fun luuTep(ten: String, mime: String, du: String) {
            thread {
                val chu = try {
                    luu(ten.replace(Regex("[^\\p{L}\\p{N}._ -]"), "_").take(80), mime.substringBefore(';'), Base64.decode(du, Base64.DEFAULT))
                } catch (_: Exception) {
                    "Chưa lưu được tệp vào máy"
                }
                man.runOnUiThread { Toast.makeText(man, chu, Toast.LENGTH_LONG).show() }
            }
        }
    }

    private fun luu(ten: String, mime: String, b: ByteArray): String {
        val anh = mime.startsWith("image/")
        val phim = mime.startsWith("video/")
        val thuMuc = if (anh) Environment.DIRECTORY_PICTURES else if (phim) Environment.DIRECTORY_MOVIES else Environment.DIRECTORY_DOWNLOADS
        if (Build.VERSION.SDK_INT < 29) {
            // Máy cũ phải xin quyền ghi bộ nhớ chung; thư mục riêng của app thì không cần quyền nào.
            val f = File(man.getExternalFilesDir(thuMuc), ten)
            f.writeBytes(b)
            return "Đã lưu: ${f.path}"
        }
        val bang = if (anh) MediaStore.Images.Media.EXTERNAL_CONTENT_URI
        else if (phim) MediaStore.Video.Media.EXTERNAL_CONTENT_URI
        else MediaStore.Downloads.EXTERNAL_CONTENT_URI
        val o = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, ten)
            put(MediaStore.MediaColumns.MIME_TYPE, mime)
            put(MediaStore.MediaColumns.RELATIVE_PATH, "$thuMuc/Nui Cam 3D")
        }
        val kho = man.contentResolver
        val u = kho.insert(bang, o) ?: throw IOException("không tạo được tệp")
        try {
            (kho.openOutputStream(u) ?: throw IOException("không mở được tệp")).use { it.write(b) }
        } catch (e: IOException) {
            kho.delete(u, null, null)
            throw e
        }
        return "Đã lưu vào $thuMuc/Nui Cam 3D"
    }

    private inner class Khach : WebViewClient() {
        override fun shouldInterceptRequest(v: WebView, q: WebResourceRequest): WebResourceResponse? {
            val u = q.url
            if (u.scheme == "blob" || u.scheme == "data") return null
            if ("${u.scheme}://${u.host}" != GOC) return thieu()
            val d = (u.path ?: "/").trimStart('/').ifEmpty { "index.html" }
            if (d.split('/').any { it == ".." }) return thieu()
            return try {
                WebResourceResponse(kieu(d), if (laChu(d)) "utf-8" else null, 200, "OK", DAU_TRANG, man.assets.open("web/$d"))
            } catch (_: IOException) {
                thieu()
            }
        }

        private fun thieu() = WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), ByteArrayInputStream(ByteArray(0)))

        /** Trang chỉ ở trong app; liên kết tới trang TsuMIND mở bằng trình duyệt của máy, mọi thứ khác bị bỏ. */
        override fun shouldOverrideUrlLoading(v: WebView, q: WebResourceRequest): Boolean {
            val u = q.url
            if ("${u.scheme}://${u.host}" == GOC) return false
            if (u.scheme == "https" && u.host in MO_NGOAI) {
                try { man.startActivity(Intent(Intent.ACTION_VIEW, u)) } catch (_: Exception) { /* máy không có trình duyệt */ }
            }
            return true
        }

        /** Máy hết bộ nhớ giết tiến trình vẽ: về màn chính thay vì để cả app sập. */
        override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean {
            Log.e("NuiCam3D", "tiến trình vẽ đã chết, sập=${d.didCrash()}")
            if (v === web) {
                moNhe = true
                khiThoat("het-bo-nho")
            }
            return true
        }
    }

    companion object {
        /** Lần chơi trước chết vì hết bộ nhớ: lần mở kế bắt đầu ở đồ hoạ Thấp. */
        private var moNhe = false
        private const val GOC = "https://appassets.androidplatform.net"
        private val MO_NGOAI = setOf("tsumind.com", "game.tsumind.com")
        private const val WEBVIEW_TOI_THIEU = 110
        private val DAU_TRANG = mapOf(
            "Cache-Control" to "no-store",
            "X-Content-Type-Options" to "nosniff",
            "Content-Security-Policy" to "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; " +
                "img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob: data:; worker-src 'self' blob:; " +
                "form-action 'none'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
        )

        /** WebView cũ hơn mức này lỗi WebGL2 (cùng ngưỡng với src/nen-tang/chan-webview.ts). Android 7 không cho hỏi: cứ thử. */
        fun duMoi(): Boolean {
            if (Build.VERSION.SDK_INT < 26) return true
            val so = WebView.getCurrentWebViewPackage()?.versionName?.substringBefore('.')?.toIntOrNull() ?: return true
            return so >= WEBVIEW_TOI_THIEU
        }

        fun xoaDuLieu() = WebStorage.getInstance().deleteAllData()

        private fun laChu(d: String) = kieu(d).let { it.startsWith("text/") || it == "application/json" }

        private fun kieu(d: String) = when (d.substringAfterLast('/').substringAfterLast('.', "")) {
            "html" -> "text/html"
            "js" -> "text/javascript"
            "css" -> "text/css"
            "json" -> "application/json"
            "svg" -> "image/svg+xml"
            "webp" -> "image/webp"
            "png" -> "image/png"
            "wasm" -> "application/wasm"
            "glb" -> "model/gltf-binary"
            "" -> "application/json" // Dữ liệu chụp từ máy chủ: /api/the-gioi, /api/ban-do-3d/public...
            else -> "application/octet-stream"
        }
    }
}
