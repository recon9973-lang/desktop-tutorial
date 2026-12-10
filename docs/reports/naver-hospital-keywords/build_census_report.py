# -*- coding: utf-8 -*-
"""census-full.json 을 템플릿에 주입해 단일 HTML 을 만든다."""
import json, io, sys
tpl = io.open(sys.argv[1] if len(sys.argv)>1 else 'census-report.tpl.html', encoding='utf-8').read()
data = io.open(sys.argv[2] if len(sys.argv)>2 else 'census-full.json', encoding='utf-8').read()
out = sys.argv[3] if len(sys.argv)>3 else 'census-report.html'
assert '__DATA__' in tpl, '__DATA__ 자리가 없다'
# </script> 가 JSON 안에 있으면 스크립트 블록이 끊긴다
io.open(out,'w',encoding='utf-8').write(tpl.replace('__DATA__', data.replace('</','<\\/')))
print(f'{out} · {len(tpl)+len(data):,} chars')
