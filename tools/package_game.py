"""Package the ready-to-play standalone file, source and offline data."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import json

root = Path(__file__).resolve().parent.parent
version = json.loads((root / "package.json").read_text())["version"]
output = root / f"Meanwhile-SF-{version}.zip"
with ZipFile(output, "w", compression=ZIP_DEFLATED, compresslevel=7) as bundle:
    bundle.write(root / "dist" / "index.html", "index.html")
    for file in sorted((root / "dist" / "web").iterdir()):
        if file.is_file() and (file.name in {"index.html", "drive.html"} or file.suffix in {".css", ".js", ".webp", ".woff2", ".bin"}):
            bundle.write(file, file.relative_to(root))
    for name in ["README.md", "AGENTS.md", "DESTRUCTION.md", "MAP-SOURCES.md", "Play Meanwhile SF.command", "package.json", "package-lock.json", "tsconfig.json", "cloudflare.config.ts", ".gitignore"]:
        bundle.write(root / name, name)
    for folder in ["assets", "tools", "tools/homes", "src", "src/breakaway", "src/structures", "tests", "tests/fixtures", "art"]:
        for file in sorted((root / folder).glob("*")):
            if file.is_file() and file.suffix in {".md", ".json", ".css", ".tsx", ".ts", ".mjs", ".png", ".py", ".bin", ".webp"}:
                bundle.write(file, file.relative_to(root))
with ZipFile(output) as bundle:
    assert bundle.testzip() is None
    assert bundle.read("index.html") == (root / "dist" / "index.html").read_bytes()
    assert bundle.read("dist/web/index.html") == (root / "dist" / "web" / "index.html").read_bytes()
    assert bundle.read("dist/web/drive.html") == (root / "dist" / "web" / "drive.html").read_bytes()
    assert bundle.read("dist/web/city.bin") == (root / "dist" / "web" / "city.bin").read_bytes()
print(output.name, output.stat().st_size, "bytes")
print("SHA-256", hashlib.sha256(output.read_bytes()).hexdigest())
