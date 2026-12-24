"""Publish the local build from the main branch and retain three downloads."""

import json
import os
import re
import subprocess
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ASSET = "BLOCK-portable.zip"


def package(dist, archive):
    manifest = (dist / "packs.js").read_text(encoding="utf-8").strip()
    packs = json.loads(manifest.removeprefix("loadPacks(").removesuffix(");"))
    if not packs or any(not p["file"].endswith(".js") for p in packs):
        raise ValueError("Expected portable JavaScript packs. Run npm run build.")
    with ZipFile(archive, "w", ZIP_DEFLATED) as out:
        for path in sorted(dist.rglob("*")):
            if path.is_file():
                out.write(path, path.relative_to(dist).as_posix())
    with ZipFile(archive) as check:
        for name in ("index.html", "menu.js", "menu.css", "city.min.js"):
            check.getinfo(name)
        for pack in packs:
            if check.getinfo("packs/" + pack["file"]).file_size != pack["size"]:
                raise ValueError("Truncated pack " + pack["file"])
        if check.testzip() is not None:
            raise ValueError("Corrupt portable archive")


def gh(*args):
    return subprocess.check_output(["gh", *args], text=True).strip()


def releases():
    pages = json.loads(gh("api", "--paginate", "--slurp",
                          "repos/{owner}/{repo}/releases?per_page=100"))
    return {r["tag_name"]: r for page in pages for r in page}


def publish(sha, archive):
    tag = "portable-" + sha[:12]
    if gh("api", "repos/{owner}/{repo}/commits/main", "--jq", ".sha") != sha:
        print("Skipping an outdated build of main.")
        return
    existing = releases().get(tag)
    if not existing:
        print(gh("release", "create", tag, str(archive), "--target", sha,
                 "--latest", "--title", "BLOCK · " + sha[:12],
                 "--notes", f"Extract {ASSET} and open index.html in a WebGL 2 browser. "
                 "Keep the packs folder beside index.html. No server is required."))
    elif existing["draft"]:
        # An interrupted asset upload may leave a draft for this exact commit.
        gh("release", "upload", tag, str(archive), "--clobber")
        gh("release", "edit", tag, "--draft=false", "--latest")

    published = {
        name: r for name, r in releases().items()
        if re.fullmatch(r"portable-[0-9a-f]{12}", name)
        and not r["draft"] and not r["prerelease"]
        and any(a["name"] == ASSET and a["state"] == "uploaded" and a["size"] > 0
                for a in r["assets"])
    }
    if tag not in published:
        raise RuntimeError("Portable download not confirmed. Skipping cleanup.")
    newest = sorted(published, key=lambda name: published[name]["published_at"],
                    reverse=True)
    for old in newest[3:]:
        print("Removing", old)
        gh("release", "delete", old, "--yes", "--cleanup-tag")


if __name__ == "__main__":
    archive = Path(os.environ["RUNNER_TEMP"]) / ASSET
    package(Path("dist"), archive)
    publish(os.environ["GITHUB_SHA"], archive)
