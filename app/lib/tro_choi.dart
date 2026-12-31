import 'dart:async';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

/// Kênh tới `MainActivity.kt`: `mo`, `dong`, `xoaDuLieu`; phía Android gọi lại `daThoat(lý do)`.
const kenhTroChoi = MethodChannel('nuicam3d/tro-choi');

/// Lý do không chơi được / bị đẩy ra. `nguoi-choi` (tự thoát) không cần nói gì.
const chuLyDo = {
  'webview-cu': ('Cần cập nhật WebView', 'Mở Google Play, cập nhật "Android System WebView" và Chrome lên bản mới nhất rồi mở lại trò chơi.'),
  'webview-thieu': ('Chưa mở được trò chơi', 'Máy đang cập nhật hoặc đã tắt "Android System WebView". Bật lại trong Cài đặt của máy rồi thử lần nữa.'),
  'het-bo-nho': ('Trò chơi đã dừng', 'Máy hết bộ nhớ. Hãy đóng bớt ứng dụng khác, rồi chọn chất lượng đồ họa Thấp trong Cài đặt của trò chơi.'),
};

Future<void> xoaDuLieuTroChoi() => kenhTroChoi.invokeMethod<void>('xoaDuLieu');

/// Giữ chỗ cho WebView đang đè lên trên. Màn này bị gỡ khỏi cây vì BẤT KỲ lý do nào (thoát, cổng cập nhật khoá app) thì WebView đóng theo.
class ManTroChoi extends StatefulWidget {
  const ManTroChoi({super.key});

  @override
  State<ManTroChoi> createState() => _ManTroChoiState();
}

class _ManTroChoiState extends State<ManTroChoi> {
  @override
  void initState() {
    super.initState();
    unawaited(SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky));
    kenhTroChoi.setMethodCallHandler((goi) async {
      if (goi.method == 'daThoat') _ra(goi.arguments as String?);
    });
    unawaited(_mo());
  }

  Future<void> _mo() async {
    String? hong;
    try {
      hong = await kenhTroChoi.invokeMethod<String>('mo');
    } on PlatformException {
      hong = 'webview-thieu';
    }
    if (hong != null) _ra(hong);
  }

  void _ra(String? lyDo) {
    if (mounted) Navigator.of(context).pop(lyDo);
  }

  @override
  void dispose() {
    kenhTroChoi.setMethodCallHandler(null);
    unawaited(kenhTroChoi.invokeMethod<void>('dong'));
    unawaited(SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge));
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => const PopScope(
    canPop: false,
    child: Scaffold(backgroundColor: Color(0xFF0F172A), body: Center(child: CircularProgressIndicator())),
  );
}
