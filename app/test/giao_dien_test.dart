import 'dart:convert';
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nuicam3d/main.dart';
import 'package:nuicam3d/man_chinh.dart';
import 'package:nuicam3d/tro_choi.dart';
import 'package:tsumind_game_kit/tsumind_game_kit.dart';

void main() {
  final goi = <String>[];
  String? traLoiMo;

  setUp(() {
    goi.clear();
    traLoiMo = null;
    TestWidgetsFlutterBinding.ensureInitialized().defaultBinaryMessenger.setMockMethodCallHandler(kenhTroChoi, (c) async {
      goi.add(c.method);
      return c.method == 'mo' ? traLoiMo : null;
    });
  });

  Future<void> dung(WidgetTester t, {Size co = const Size(800, 360)}) async {
    t.view.devicePixelRatio = 1;
    t.view.physicalSize = co;
    addTearDown(t.view.reset);
    await t.pumpWidget(UngDungGame(thongTin: thongTinGame, noi: NoiLuuBoNho(), manDau: (_) => const ManChinh()));
    await t.pump();
  }

  Future<void> vaoChoi(WidgetTester t) async {
    await t.tap(find.text('Chơi'));
    await t.pump();
    await t.pump(const Duration(milliseconds: 500));
  }

  Future<void> androidBao(WidgetTester t, String lyDo) async {
    await t.binding.defaultBinaryMessenger.handlePlatformMessage(
      kenhTroChoi.name,
      const StandardMethodCodec().encodeMethodCall(MethodCall('daThoat', lyDo)),
      (_) {},
    );
    await t.pump();
    await t.pump(const Duration(milliseconds: 500));
  }

  for (final co in const [Size(568, 320), Size(800, 360), Size(1280, 800)]) {
    testWidgets('màn chính ${co.width.toInt()}x${co.height.toInt()}: không tràn, thấy nút Chơi', (t) async {
      await dung(t, co: co);
      expect(t.takeException(), isNull);
      expect(find.text('Chơi').hitTestable(), findsOneWidget);
    });
  }

  testWidgets('Chơi mở trò chơi, thoát thì về màn chính và đóng WebView', (t) async {
    await dung(t);
    await vaoChoi(t);
    expect(find.byType(ManTroChoi), findsOneWidget);
    expect(goi, ['mo']);
    await androidBao(t, 'nguoi-choi');
    expect(find.byType(ManTroChoi), findsNothing);
    expect(goi, ['mo', 'dong']);
    expect(find.byType(AlertDialog), findsNothing);
  });

  testWidgets('WebView quá cũ: báo cách cập nhật, không kẹt ở màn chờ', (t) async {
    traLoiMo = 'webview-cu';
    await dung(t);
    await vaoChoi(t);
    await t.pump(const Duration(milliseconds: 500));
    expect(find.byType(ManTroChoi), findsNothing);
    expect(find.text('Cần cập nhật WebView'), findsOneWidget);
  });

  testWidgets('cây trò chơi bị gỡ (cổng cập nhật khoá app): WebView đóng theo', (t) async {
    await dung(t);
    await vaoChoi(t);
    await t.pumpWidget(const SizedBox());
    expect(goi.last, 'dong');
  });

  test('một số phiên bản ở package.json, pubspec.yaml và màn Giới thiệu', () {
    final web = (jsonDecode(File('../package.json').readAsStringSync()) as Map)['version'];
    final app = RegExp(r'^version: ([\d.]+)\+\d+$', multiLine: true).firstMatch(File('pubspec.yaml').readAsStringSync())![1];
    expect(app, web);
    expect(thongTinGame.phienBan, web);
  });
}
