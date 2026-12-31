import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tsumind_game_kit/tsumind_game_kit.dart';

import 'tro_choi.dart';

/// Màn mở đầu nằm ngang: ảnh chụp từ trò chơi làm nền, tên và nút Chơi bên trái. Nền luôn tối nên chữ trắng ở cả hai chế độ màu.
class ManChinh extends StatelessWidget {
  const ManChinh({super.key});

  Future<void> _choi(BuildContext context) async {
    DichVuGame.cua(context).phanHoi.cham();
    final lyDo = await Navigator.of(context).push<String>(PageRouteBuilder<String>(pageBuilder: (_, _, _) => const ManTroChoi()));
    final chu = lyDo == null ? null : chuLyDo[lyDo];
    if (chu == null || !context.mounted) return;
    await showDialog<void>(
      context: context,
      builder: (c) => AlertDialog(
        title: Text(chu.$1),
        content: Text(chu.$2),
        actions: [FilledButton(onPressed: () => Navigator.pop(c), child: const Text('Đã hiểu'))],
      ),
    );
  }

  void _mo(BuildContext context, Widget man) {
    DichVuGame.cua(context).phanHoi.cham();
    Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => man));
  }

  @override
  Widget build(BuildContext context) {
    final t = DichVuGame.cua(context).thongTin;
    final tt = Theme.of(context).textTheme;
    Widget nutTron(String nhan, IconData bieuTuong, VoidCallback khiCham) => IconButton.filledTonal(
      tooltip: nhan,
      onPressed: khiCham,
      style: IconButton.styleFrom(backgroundColor: const Color(0x8C0F172A), foregroundColor: Colors.white, minimumSize: const Size(48, 48)),
      icon: Icon(bieuTuong),
    );
    // Nền ảnh luôn tối: chữ trên thanh trạng thái màu sáng, thanh điều hướng trong suốt thay cho dải trắng của máy.
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light.copyWith(
        statusBarColor: Colors.transparent,
        systemNavigationBarColor: Colors.transparent,
        systemNavigationBarIconBrightness: Brightness.light,
        systemNavigationBarContrastEnforced: false,
      ),
      child: Scaffold(
        backgroundColor: const Color(0xFF0F172A),
        body: Stack(
          fit: StackFit.expand,
          children: [
            Image.asset('assets/nen.webp', fit: BoxFit.cover, excludeFromSemantics: true),
            const DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(colors: [Color(0xF20F172A), Color(0xB30F172A), Color(0x1A0F172A)], stops: [0, 0.45, 0.85]),
              ),
            ),
            SafeArea(
              minimum: const EdgeInsets.all(20),
              child: Align(
                alignment: Alignment.centerLeft,
                child: SingleChildScrollView(
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 380),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Image.asset(t.logo, width: 72, height: 72, semanticLabel: 'Biểu tượng ${t.ten}'),
                        const SizedBox(height: 12),
                        Text(
                          t.ten,
                          style: tt.headlineLarge?.copyWith(color: Colors.white, fontWeight: FontWeight.w800),
                        ),
                        const SizedBox(height: 8),
                        Text(t.moTa, style: tt.bodyLarge?.copyWith(color: const Color(0xFFE2E8F0))),
                        const SizedBox(height: 20),
                        SizedBox(
                          width: 240,
                          child: FilledButton.icon(
                            onPressed: () => _choi(context),
                            icon: const Icon(Icons.play_arrow_rounded, size: 28),
                            label: const Text('Chơi'),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
            SafeArea(
              child: Align(
                alignment: Alignment.topRight,
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    spacing: 8,
                    children: [
                      nutTron('Cách chơi', Icons.help_outline_rounded, () => moHuongDan(context)),
                      nutTron('Cài đặt', Icons.settings_outlined, () => _mo(context, const ManCaiDat(khiXoaTienDo: xoaDuLieuTroChoi))),
                      nutTron('Giới thiệu', Icons.info_outline_rounded, () => _mo(context, const ManGioiThieu())),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
