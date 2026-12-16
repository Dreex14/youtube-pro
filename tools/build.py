"""
Empaqueta los módulos de src/ en un único archivo por entorno de la página:

  build/content.js  (mundo aislado)  = defaults + lang + core + features/* + index
  build/main.js     (mundo MAIN)     = defaults + lang + player

El navegador carga así un solo script por entorno: no hay orden de carga ni
archivos compartidos entre mundos que puedan fallar. El código fuente sigue
siendo el de src/; tras modificarlo, ejecuta:  python tools/build.py
"""
import json, pathlib

raiz = pathlib.Path(__file__).resolve().parent.parent
m = json.loads((raiz / "manifest.json").read_text(encoding="utf-8"))

CONTENT = [
    "src/shared/defaults.js", "src/shared/lang.js", "src/content/core.js",
    "src/content/features/watched.js", "src/content/features/channel.js",
    "src/content/features/links.js", "src/content/features/dates.js",
    "src/content/features/theater.js", "src/content/features/multitab.js", "src/content/features/title.js",
    "src/content/features/langmenu.js",
    "src/content/features/dislikes.js", "src/content/index.js",
]
MAIN = ["src/shared/defaults.js", "src/shared/lang.js", "src/main/player.js"]

def empaquetar(nombre, archivos):
    partes = [f"/* YouTube Pro {m['version']} — {nombre} (generado por tools/build.py; no editar a mano) */"]
    for f in archivos:
        texto = (raiz / f).read_text(encoding="utf-8")
        partes.append(f"\n/* ===== {f} ===== */\n;(function(){{ try {{\n{texto}\n}} catch (e) {{ console.error('[YouTube Pro] error en {f}:', e); }} }})();")
    destino = raiz / "build" / nombre
    destino.write_text("\n".join(partes) + "\n", encoding="utf-8")
    print("generado", destino.relative_to(raiz), len(archivos), "módulos")

empaquetar("content.js", CONTENT)
empaquetar("main.js", MAIN)
