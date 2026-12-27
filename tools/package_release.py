"""Build deterministic, standalone player and GitHub source ZIPs from a release."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED, ZIP_STORED

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "docs"
DIST = ROOT / "dist"
TOP = (".gitattributes", ".gitignore", "README.md", "GUIDE.md", "CREDITS.md", "REFERENCES.md",
       "package.json", "package-lock.json")
SITE_FILES = ("index.html", "game.html", "launch.js", "launch.css", "trailer.mp4",
              "flight.webp", "canopy.webp", "turn.webp", "bay.webp", "map.webp")
TYPES = {"assets": {".glb", ".txt", ".json", ".webp"},
         "src": {".js", ".css", ".html"}, "tests": {".js"},
         "tools": {".js", ".html", ".py", ".json", ".txt"}}


def source_files():
    yield from (ROOT / file for file in TOP)
    yield from (SITE / file for file in (*SITE_FILES, ".nojekyll"))
    for folder, extensions in TYPES.items():
        base = ROOT / folder
        for item in base.rglob("*"):
            if any(s.startswith(".") or s in {"node_modules", "__pycache__"}
                   for s in item.relative_to(base).parts):
                continue
            if item.is_symlink():
                raise ValueError(f"Symlink in source tree: {item}")
            if item.is_file() and item.suffix in extensions:
                yield item


def pack(name, base, paths):
    out = DIST / name
    tmp = out.with_suffix(".zip.part")
    files = sorted(paths)
    with ZipFile(tmp, "w") as archive:
        for path in files:
            if not path.is_file() or path.resolve() != path:
                raise ValueError(f"Missing or linked release file: {path}")
            info = ZipInfo(path.relative_to(base).as_posix(), (2026, 12, 27, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            mode = ZIP_STORED if path.suffix in {".mp4", ".webp"} else ZIP_DEFLATED
            archive.writestr(info, path.read_bytes(), mode, compresslevel=9)
    with ZipFile(tmp) as archive:
        if archive.testzip() or len(set(archive.namelist())) != len(files):
            raise ValueError("Archive failed CRC or filename check")
    tmp.replace(out)
    print(out.name, len(files), "files,", out.stat().st_size, "bytes")


if __name__ == "__main__":
    DIST.mkdir(exist_ok=True)
    if (DIST / "PUBG Replication.html").read_bytes() != (SITE / "game.html").read_bytes():
        raise ValueError("Run npm run build to refresh the game before packaging")
    pack("PUBG Replication source.zip", ROOT, source_files())
    pack("PUBG Replication - Play.zip", SITE, (SITE / f for f in SITE_FILES))
