"""Thêm bản dịch tiếng Anh vào cuối TU_DIEN_EN (src/loi/tu-dien-en.ts). Dùng: python3 tools/them-ban-dich.py <tệp JSON {vi: en}>."""
import json, sys
p = 'src/loi/tu-dien-en.ts'
s = open(p, encoding='utf8').read()
moi = json.load(open(sys.argv[1], encoding='utf8'))
dong = ''.join(f'  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)},\n' for k, v in moi.items() if json.dumps(k, ensure_ascii=False) + ':' not in s and "'" + k.replace("'", "\\'") + "':" not in s)
i = s.rindex('};')
open(p, 'w', encoding='utf8').write(s[:i] + dong + s[i:])
print('them', dong.count('\n'))
