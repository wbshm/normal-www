"""Regenerate Taiwan lesson text using the same converter as the iOS project."""
import argparse
import json
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('ma',type=Path)
parser.add_argument('--write',action='store_true',help='Overwrite the generated Taiwan lesson translations')
args = parser.parse_args()
sys.path.insert(0,str(args.ma / 'tools/zh_hant'))
from build import convert

replacements = {
    '白髮':'白發','臺灣':'台灣', '支持':'支援', '本地存儲':'本機儲存','在線學習':'線上學習',
    '用戶':'使用者','屏幕':'螢幕','反饋':'回饋','文件':'檔案','啓':'啟','界面':'介面',
    '網絡':'網路','鏈接':'連結','手裏':'手裡','牌裏':'牌裡','這裏':'這裡','哪裏':'哪裡',
    '裏面':'裡面','視頻':'影片','賬戶':'帳號','賬號':'帳號','帳戶':'帳號','軟件':'軟體',
    '教程':'教學','設備':'裝置','臺麻':'台麻','聽口':'聽牌張','擴展':'延伸','應用內購買':'App 內購買'
}
files = sorted((root/'src/content/tilesense').glob('*.json'))
data = [json.loads(p.read_text()) for p in files]
practice = root/'src/data/tilesense-practice.json'
labels = json.loads(practice.read_text())
drills = root/'src/data/tilesense-drills.json'
sequences = json.loads(drills.read_text())
documents = dict(zip(files,data))
documents.update({practice: labels, drills: sequences})
translations = [(p,d['copy']) for p,d in zip(files,data)] + [(practice,labels)]
translations.extend((drills,s['copy']) for steps in sequences.values() for s in steps)
out = convert([json.dumps(t['zh'],ensure_ascii=False) for _,t in translations])
assert len(translations) == len(out)
changed = set()
for (p, localized), value in zip(translations,out):
    for a,b in replacements.items():
        value=value.replace(a,b)
    translated=json.loads(value)
    if localized.get('zh-tw') != translated:
        localized['zh-tw']=translated
        changed.add(p)
if changed and not args.write:
    raise SystemExit('Regenerate and review: '+', '.join(p.name for p in sorted(changed)))
for p in changed:
    p.write_text(json.dumps(documents[p],ensure_ascii=False,indent=2)+'\n')
print('Taiwan lesson + interaction translations checked:',len(translations),'changed:',len(changed))
