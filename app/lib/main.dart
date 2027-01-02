import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tsumind_game_kit/tsumind_game_kit.dart';

import 'man_chinh.dart';

const thongTinGame = ThongTinGame(
  id: 'nuicam3d',
  ten: 'Núi Cấm 3D',
  moTa: 'Đi bộ, lái xe và bay khắp xã Núi Cấm dựng từ địa hình thật. Chơi được khi không có mạng.',
  phienBan: '0.94.1',
  logo: 'assets/logo.png',
  mauNhan: Color(0xFF2E7D4F),
  trangWeb: 'game.tsumind.com/nuicam3d/',
  cachChoi: [
    ('Di chuyển', 'Cần điều khiển ở góc trái. Kéo một ngón ở nửa phải màn hình để xoay góc nhìn, chụm hai ngón để thu phóng.', Icons.gamepad_rounded),
    ('Đi bộ, lái xe hay bay', 'Hàng nút phía trên đổi phương tiện, đổi góc nhìn và bật chế độ bay để ngắm toàn cảnh.', Icons.two_wheeler_rounded),
    ('Ghé các địa danh', 'Chạm bản đồ nhỏ để mở bản đồ lớn và tới nhanh một nơi. Mỗi địa danh đã ghé được ghi vào sổ tay.', Icons.place_rounded),
    ('Thoát trò chơi', 'Bấm nút Quay lại của máy để mở Cài đặt, rồi chọn Thoát trò chơi.', Icons.logout_rounded),
  ],
);

Future<void> main() => chayGame(
  thongTin: thongTinGame,
  manDau: (_) => const ManChinh(),
  huong: const [DeviceOrientation.landscapeLeft, DeviceOrientation.landscapeRight],
);
