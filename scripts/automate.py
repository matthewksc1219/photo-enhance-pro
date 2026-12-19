#!/usr/bin/env python3
"""一鍵自動化流水線：測試 → 密鑰掃描 → 打包 zip → SHA-256 → manifest → 報告。
用法：python3 scripts/automate.py [--out DIR]"""
import hashlib, json, os, re, subprocess, sys, zipfile
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.expanduser('~/workspace/your_files')
if '--out' in sys.argv:
    OUT = sys.argv[sys.argv.index('--out') + 1]

def files():
    out = []
    for dp, dns, fns in os.walk(ROOT):
        dns[:] = [d for d in dns if d not in ('.git', 'node_modules')]
        for f in fns:
            p = os.path.join(dp, f)
            out.append(os.path.relpath(p, ROOT))
    return sorted(out)

def main():
    print('== 1. Tests ==')
    r = subprocess.run(['node', 'tests/run-tests.js'], cwd=ROOT)
    if r.returncode != 0:
        print('TESTS FAILED'); return 1
    print('== 2. Secret scan ==')
    pat = re.compile(r'hf_[A-Za-z0-9]{20,}|r8_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{32,}')
    bad = []
    for rel in files():
        if rel.endswith('run-tests.js'):
            continue
        s = open(os.path.join(ROOT, rel), encoding='utf-8', errors='ignore').read()
        if pat.search(s):
            bad.append(rel)
    if bad:
        print('SECRET-LIKE CONTENT:', bad); return 1
    print('clean')
    print('== 3. Package ==')
    os.makedirs(OUT, exist_ok=True)
    zpath = os.path.join(OUT, 'PhotoEnhancePro.zip')
    manifest = {'app': '舊相回光 Mendlume Studio', 'version': '1.2.2',
                'built': datetime.now(timezone.utc).isoformat(), 'files': []}
    with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
        for rel in files():
            full = os.path.join(ROOT, rel)
            data = open(full, 'rb').read()
            z.write(full, os.path.join('PhotoEnhancePro', rel))
            manifest['files'].append({'path': rel, 'bytes': len(data),
                'sha256': hashlib.sha256(data).hexdigest()})
    digest = hashlib.sha256(open(zpath, 'rb').read()).hexdigest()
    open(zpath + '.sha256', 'w').write(digest + '  PhotoEnhancePro.zip\n')
    manifest['zip_sha256'] = digest
    mpath = os.path.join(OUT, 'PhotoEnhancePro.manifest.json')
    json.dump(manifest, open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print(f"zip: {zpath} ({os.path.getsize(zpath)} bytes)")
    print(f"sha256: {digest}")
    print(f"manifest: {mpath} ({len(manifest['files'])} files)")
    print('== Done: tests passed, secret scan clean, package ready ==')
    return 0

if __name__ == '__main__':
    sys.exit(main())
