"""Publish only legacy links on GitHub Pages. Cloudflare serves the games."""
from pathlib import Path
from urllib.parse import quote

for path in [Path("index.html"), *(p.relative_to("public") for p in Path("public/games").rglob("*.html"))]:
    out = Path("_redirects") / path
    out.parent.mkdir(parents=True, exist_ok=True)
    url = "https://zhenda-games.pages.dev/" + quote(path.as_posix().removesuffix("index.html"))
    out.write_text(f"""<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>网站已迁移</title>
<link rel="canonical" href="{url}">
<script>location.replace("{url}" + location.search + location.hash)</script>
<noscript><meta http-equiv="refresh" content="0;url={url}"></noscript>
<p>网站已迁移，<a href="{url}">前往新地址</a>。</p>
</html>
""", encoding="utf-8")
