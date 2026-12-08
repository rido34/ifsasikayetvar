#!/usr/bin/env python3
"""Cloudflare MCP bağlayıcısının `execute` aracı için dağıtım kodu üretir (wrangler girişi olmadan dağıtım).

Önce:  npm run cf:build && npx wrangler deploy --dry-run --outdir /tmp/wr-out
       python3 -m venv /tmp/bv && /tmp/bv/bin/pip install blake3
Sonra: /tmp/bv/bin/python scripts/mcp-deploy/gen_payload.py /tmp/wr-out /tmp/deploy-code.js
Çıkan dosyayı `execute` aracının `code` argümanına "$file:/tmp/deploy-code.js" olarak verin.

Yük sınırı (4 MiB): tüm varlıklar gömülürse sınır aşılabilir. Bu durumda iki adımlı kullanın:
  1) /tmp/bv/bin/python scripts/mcp-deploy/gen_payload.py /tmp/wr-out /tmp/deploy-code.js --probe /tmp/probe.js
     /tmp/probe.js'i `execute` ile çalıştırın: sunucunun EKSİK dediği varlık özetlerini (hash) döndürür (hiçbir şey yüklemez).
  2) Dönen listeyi /tmp/need.json olarak kaydedin ve: ... gen_payload.py /tmp/wr-out /tmp/deploy-code.js --need /tmp/need.json
     Yalnızca eksik varlıklar gömülür; sunucu başka bir varlık isterse kod yüklemeden önce hata verir.
Not: Worker girişi artık worker/custom-worker.ts (OpenNext + ziyaret sayacı + günlük rapor cron'u); çıktı modülü deploy-config.json `main_module` (custom-worker.js).
Cron (06:00 UTC) ayrı API ile ayarlanır: scripts/mcp-deploy/set-cron.js.
Kod: varlıkları (assets) yükler, sonra Worker'ı (modüller + bağlamalar) PUT eder. SESSION_SECRET korunur (keep_bindings).
"""
import base64, glob, gzip, json, mimetypes, os, sys
from blake3 import blake3

args = sys.argv[1:]
def opt(name):
    if name in args:
        i = args.index(name); v = args[i + 1]; del args[i:i + 2]; return v
    return None
probe_path, need_path = opt("--probe"), opt("--need")
outdir, target = args[0], args[1]
NEED = set(json.load(open(need_path))) if need_path else None
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ASSETS = os.path.join(ROOT, ".open-next", "assets")
cfg = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "deploy-config.json")))

def gz64(b: bytes) -> str:
    return base64.b64encode(gzip.compress(b, 9, mtime=0)).decode()

manifest, files, types = {}, {}, {}
headers_txt = None
for dp, _, fns in os.walk(ASSETS):
    for fn in fns:
        full = os.path.join(dp, fn)
        rel = os.path.relpath(full, ASSETS).replace(os.sep, "/")
        data = open(full, "rb").read()
        if rel in ("_headers", "_redirects", ".assetsignore"):
            if rel == "_headers":
                headers_txt = data.decode()
            continue
        ext = os.path.splitext(fn)[1][1:]
        h = blake3((base64.b64encode(data).decode() + ext).encode()).hexdigest()[:32]
        manifest["/" + rel] = {"hash": h, "size": len(data)}
        if NEED is None or h in NEED:
            files[h] = {"b64gz": gz64(data), "type": mimetypes.guess_type(fn)[0] or "application/null"}
        types[h] = mimetypes.guess_type(fn)[0] or "application/null"

mods = {}
for p in glob.glob(os.path.join(outdir, "*")):
    n = os.path.basename(p)
    if n.endswith(".map") or n == "README.md":
        continue
    mods[n] = {"b64gz": gz64(open(p, "rb").read()), "type": "application/wasm" if n.endswith(".wasm") else "application/javascript+module"}

js = """async () => {
  const CFG = %s;
  const MANIFEST = %s;
  const FILES = %s;
  const MODS = %s;
  const HEADERS_TXT = %s;
  const bytes = async (b64gz) => {
    const bin = Uint8Array.from(atob(b64gz), (c) => c.charCodeAt(0));
    return new Uint8Array(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  };
  const base = `/accounts/${accountId}/workers`;
  // 1) varlık yükleme oturumu
  const sess = (await cloudflare.request({ method: 'POST', path: `${base}/scripts/${CFG.name}/assets-upload-session`, body: { manifest: MANIFEST } })).result;
  let jwt = sess.jwt;
  const buckets = sess.buckets || [];
  // 2) eksik varlıkları yükle (base64 gövde)
  const missing = buckets.flat().filter((h) => !FILES[h]);
  if (missing.length) throw new Error('Gömülü olmayan varlık isteniyor (yeniden --need ile üretin): ' + missing.join(','));
  for (const bucket of buckets) {
    const fd = new FormData();
    for (const h of bucket) {
      const raw = await bytes(FILES[h].b64gz);
      let s = ''; for (let i = 0; i < raw.length; i += 0x8000) s += String.fromCharCode.apply(null, raw.subarray(i, i + 0x8000));
      fd.append(h, new Blob([btoa(s)], { type: FILES[h].type }), h);
    }
    const up = await cloudflare.request({ method: 'POST', path: `${base}/assets/upload`, query: { base64: true }, headers: { Authorization: 'Bearer ' + sess.jwt }, body: fd });
    if (up && up.result && up.result.jwt) jwt = up.result.jwt;
  }
  // 3) Worker'ı yükle
  const metadata = {
    main_module: CFG.main_module || 'worker.js',
    compatibility_date: CFG.compatibility_date,
    compatibility_flags: CFG.compatibility_flags,
    bindings: CFG.bindings,
    keep_bindings: ['secret_text'],
    observability: { enabled: true },
    assets: { jwt, config: { _headers: HEADERS_TXT } },
  };
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  for (const [name, m] of Object.entries(MODS)) form.append(name, new Blob([await bytes(m.b64gz)], { type: m.type }), name);
  const res = await cloudflare.request({ method: 'PUT', path: `${base}/scripts/${CFG.name}`, body: form });
  return { buckets: buckets.length, uploaded: buckets.flat().length, manifestFiles: Object.keys(MANIFEST).length, result: { id: res.result && res.result.id, etag: res.result && res.result.etag, modified_on: res.result && res.result.modified_on, startup_time_ms: res.result && res.result.startup_time_ms }, success: res.success };
}""" % tuple(json.dumps(x, ensure_ascii=False) for x in (cfg, manifest, files, mods, headers_txt))
open(target, "w").write(js)
if probe_path:
    probe = """async () => {
  const sess = (await cloudflare.request({ method: 'POST', path: `/accounts/${accountId}/workers/scripts/%s/assets-upload-session`, body: { manifest: %s } })).result;
  return { need: (sess.buckets || []).flat() };
}""" % (cfg["name"], json.dumps(manifest))
    open(probe_path, "w").write(probe)
    print("probe bytes:", len(probe))
print("assets:", len(manifest), "to upload files:", len(files), "modules:", list(mods), "bytes:", len(js))
