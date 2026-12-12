#!/usr/bin/env python3
"""Validate and assemble a dependency-free static GitHub Pages artifact."""
from __future__ import annotations
import argparse
import base64
from hashlib import sha256
from html import escape, unescape
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import shutil
from urllib.parse import unquote, urlsplit
from xml.sax.saxutils import escape as xml_escape

ROOT = Path(__file__).resolve().parents[1]
PAGES = ("index.html", "talks.html", "events.html", "talk.html",
         "handbook.html", "collaboration.html", "links.html", "team.html")
ASSETS = ROOT / "assets"
OUTPUT = ROOT / "_site"
IMPORT = re.compile(r"""(\bfrom\s*['"])(\./[^'"]+\.js)(['"])""")
CSS_URL = re.compile(r"""url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)""")
HTML_ASSET = re.compile(r"""((?:href|src)=["'])(assets/[^"'?#]+)(["'])""")
JS_IMAGE = re.compile(r"""(assets/images/[A-Za-z0-9_./-]+\.(?:png|jpe?g|svg))(?=[?'"])""")
CSS_IMAGE = re.compile(r"""(url\(\s*['"]?)(\.\./images/[A-Za-z0-9_./-]+)(['"]?\s*\))""")
SEO_BLOCK = re.compile(r'<!-- SEO:START -->.*?<!-- SEO:END -->', re.S)
TRANSLATED = re.compile(r'(<(\w+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>)([^<]*)(</\2>)')


def english_copy(root: Path) -> dict:
    source = (root / 'assets/js/i18n.js').read_text(encoding='utf-8')
    return json.loads(source.removeprefix('export const translations = ').strip().removesuffix(';'))['en']


def site_identity(root: Path) -> dict:
    home = (root / 'index.html').read_text(encoding='utf-8')
    origin = re.search(r'<link rel="canonical" href="([^"]+)">', home)[1].rstrip('/')
    parsed = urlsplit(origin)
    if parsed.scheme != 'https' or not parsed.netloc or parsed.path or parsed.query or parsed.fragment:
        raise ValueError('Homepage canonical must define an HTTPS site origin')
    image = unescape(re.search(r'<meta property="og:image" content="([^"]+)">', home)[1])
    if not image.startswith(origin + '/'):
        raise ValueError('Social image must belong to the canonical site')
    check_ref(urlsplit(image).path, root / 'index.html', root)
    return {'origin': origin, 'image': image,
            'name': unescape(re.search(r'<title>(.*?)</title>', home)[1]),
            **{key: unescape(re.search(r'<meta property="og:image:' + key + r'" content="([^"]+)">', home)[1])
               for key in ('alt', 'type', 'width', 'height')}}


def page_url(identity: dict, name: str) -> str:
    return identity['origin'] + '/' + ('' if name == 'index.html' else name)


def render_page(source: str, name: str, identity: dict, copy: dict) -> str:
    title = unescape(re.search(r'<title>(.*?)</title>', source)[1])
    description = unescape(re.search(r'<meta name="description" content="([^"]+)">', source)[1])
    url = page_url(identity, name)
    values = {
        'og:site_name': identity['name'], 'og:type': 'website', 'og:title': title,
        'og:description': description, 'og:url': url, 'og:locale': 'en_US',
        'og:image': identity['image'],
        **{'og:image:' + key: identity[key] for key in ('alt', 'type', 'width', 'height')},
        'twitter:card': 'summary_large_image', 'twitter:title': title,
        'twitter:description': description, 'twitter:image': identity['image'],
        'twitter:image:alt': identity['alt'],
    }
    # Query-selected Talk details set their own canonical after resolving the ID.
    tags = [] if name == 'talk.html' else [f'<link rel="canonical" href="{escape(url, quote=True)}">']
    tags.extend(f'<meta {"name" if key.startswith("twitter:") else "property"}="{key}" content="{escape(value, quote=True)}">'
                for key, value in values.items())
    schema = {'@context': 'https://schema.org', '@type': 'WebPage', '@id': url,
              'url': url, 'name': title, 'description': description, 'inLanguage': 'en',
              'isPartOf': {'@type': 'WebSite', '@id': identity['origin'] + '/#website',
                           'url': identity['origin'] + '/', 'name': identity['name']}}
    encoded = json.dumps(schema, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    tags.append(f'<script type="application/ld+json">{encoded}</script>')
    block = '<!-- SEO:START -->\n  ' + '\n  '.join(tags) + '\n  <!-- SEO:END -->'
    source = SEO_BLOCK.sub(lambda _: block, source)
    digest = base64.b64encode(sha256(encoded.encode()).digest()).decode()
    source = re.sub(r"script-src 'self'(?: 'sha256-[^']+')?;", f"script-src 'self' 'sha256-{digest}';", source)
    return TRANSLATED.sub(lambda m: m[1] + escape(copy[m[3]], quote=False) + m[5], source)


def discovery(root: Path, identity: dict) -> dict[str, str]:
    urls = [page_url(identity, name) for name in PAGES if name != 'talk.html']
    ids = re.findall(r"^\s+id:\s*'([^']+)'", (root / 'assets/js/talks-data.js').read_text(encoding='utf-8'), re.M)
    urls.extend(identity['origin'] + '/talk.html?id=' + talk_id for talk_id in ids)
    return {
        'robots.txt': (root / 'robots.txt').read_text(encoding='utf-8').rstrip() + '\nSitemap: ' + identity['origin'] + '/sitemap.xml\n',
        'sitemap.xml': '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
            ''.join('  <url><loc>' + xml_escape(url) + '</loc></url>\n' for url in urls) + '</urlset>\n',
    }



class PageRefs(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []
        self.translations = set()
        self.chrome = set()

    def handle_starttag(self, tag, attrs):
        props = dict(attrs)
        self.chrome.update(key for key in ("data-site-header", "data-site-footer") if key in props)
        if props.get("data-i18n"):
            self.translations.add(props["data-i18n"])
        for name in ("src", "href", "poster", "data-demo"):
            if props.get(name):
                self.refs.append(props[name])


def check_ref(ref: str, file: Path, root: Path) -> None:
    parsed = urlsplit(ref)
    if not parsed.path or parsed.scheme or parsed.netloc or ref.startswith(("#", "//")):
        return
    rel = unquote(parsed.path)
    target = root / rel.lstrip("/") if rel.startswith("/") else file.parent / rel
    target = target.resolve()
    if not target.is_relative_to(root.resolve()) or not target.is_file():
        raise ValueError(f"Invalid local reference in {file.relative_to(root)}: {ref}")


def translation_keys(root: Path) -> set[str]:
    text = (root / "assets/js/i18n.js").read_text(encoding="utf-8")
    payload = text.removeprefix("export const translations = ").strip().removesuffix(";")

    def no_duplicates(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError(f"Duplicate translation key: {key}")
            result[key] = value
        return result

    data = json.loads(payload, object_pairs_hook=no_duplicates)
    required = ("zh", "zh-Hant", "en")
    missing = [locale for locale in required if locale not in data]
    if missing:
        raise ValueError(f"Missing translation locales: {', '.join(missing)}")
    key_sets = [set(data[locale].keys()) for locale in required]
    if not all(keys == key_sets[0] for keys in key_sets[1:]):
        raise ValueError("Unmatched trilingual keys across zh, zh-Hant, and en")
    return key_sets[0]


def verify(root: Path) -> None:
    keys = translation_keys(root)
    identity = site_identity(root)
    copy = english_copy(root)
    for name in PAGES:
        file = root / name
        source = file.read_text(encoding="utf-8")
        if len(SEO_BLOCK.findall(source)) != 1 or render_page(source, name, identity, copy) != source:
            raise ValueError(f'Stale SEO or English content in {name}; run scripts/build_site.py --sync')
        canonical_count = len(re.findall(r'<link\b[^>]*rel="canonical"', source))
        if canonical_count != (0 if name == 'talk.html' else 1):
            raise ValueError(f'Unexpected canonical count in {name}')
        if len(re.findall(r'<meta\b[^>]*name="description"', source)) != 1:
            raise ValueError(f'Expected one description in {name}')
        parser = PageRefs()
        parser.feed(source)
        if parser.chrome != {"data-site-header", "data-site-footer"}:
            raise ValueError(f"Missing shared layout placeholders in {name}")
        for ref in parser.refs:
            check_ref(ref, file, root)
        if parser.translations - keys:
            raise ValueError(f"Missing translations in {name}: {sorted(parser.translations - keys)}")
    for file in (root / "assets/css").glob("*.css"):
        for double, single, bare in CSS_URL.findall(file.read_text(encoding="utf-8")):
            ref = (double or single or bare).strip()
            if not ref.startswith("data:"):
                check_ref(ref, file, root)
    for file in (root / "assets/js").glob("*.js"):
        script = file.read_text(encoding="utf-8")
        for ref in re.findall(r"""\bfrom\s*['"]([^'"]+)['"]""", script):
            check_ref(ref, file, root)
        for ref in JS_IMAGE.findall(script):
            check_ref(ref, root / "index.html", root)
    manifest = root / "assets/favicon/site.webmanifest"
    for icon in json.loads(manifest.read_text(encoding="utf-8")).get("icons", []):
        check_ref(icon["src"], manifest, root)
    talks = (root / "assets/js/talks-data.js").read_text(encoding="utf-8")
    ids = re.findall(r"^\s+id:\s*'([^']+)'", talks, re.M)
    if not ids or len(ids) != len(set(ids)):
        raise ValueError("Missing or duplicated Talk IDs")
    print(f"Verified {len(PAGES)} pages, {len(keys)} translation keys, {len(ids)} Talks and resources")


def fingerprint() -> str:
    digest = sha256()
    for file in sorted(ASSETS.rglob("*")):
        if file.is_file():
            digest.update(file.relative_to(ROOT).as_posix().encode())
            digest.update(file.read_bytes())
    return digest.hexdigest()[:12]


def build() -> None:
    verify(ROOT)
    if OUTPUT.exists():
        shutil.rmtree(OUTPUT)
    OUTPUT.mkdir()
    shutil.copytree(ASSETS, OUTPUT / "assets")
    version = fingerprint()
    for name in PAGES:
        original = (ROOT / name).read_text(encoding="utf-8")
        rendered = HTML_ASSET.sub(lambda m: m[1] + m[2] + "?v=" + version + m[3], original)
        (OUTPUT / name).write_text(rendered, encoding="utf-8")
    for name, text in discovery(ROOT, site_identity(ROOT)).items():
        (OUTPUT / name).write_text(text, encoding='utf-8')
    for file in (OUTPUT / "assets/js").glob("*.js"):
        script = file.read_text(encoding="utf-8")
        script = IMPORT.sub(lambda m: m[1] + m[2] + "?v=" + version + m[3], script)
        script = JS_IMAGE.sub(lambda m: m[1] + "?v=" + version, script)
        file.write_text(script, encoding="utf-8")
    for file in (OUTPUT / "assets/css").glob("*.css"):
        css = file.read_text(encoding="utf-8")
        css = CSS_IMAGE.sub(lambda m: m[1] + m[2] + "?v=" + version + m[3], css)
        file.write_text(css, encoding="utf-8")
    manifest = OUTPUT / "assets/favicon/site.webmanifest"
    metadata = json.loads(manifest.read_text(encoding="utf-8"))
    for icon in metadata.get("icons", []):
        icon["src"] = urlsplit(icon["src"]).path + "?v=" + version
    manifest.write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    shutil.copy2(ROOT / ".nojekyll", OUTPUT / ".nojekyll")
    verify(OUTPUT)
    print(f"Built verified _site/ with unified asset version {version}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--build", action="store_true")
    parser.add_argument("--sync", action="store_true", help="Refresh source SEO and English text from their owners")
    args = parser.parse_args()
    if args.sync:
        identity, copy = site_identity(ROOT), english_copy(ROOT)
        for name in PAGES:
            path = ROOT / name
            path.write_text(render_page(path.read_text(encoding='utf-8'), name, identity, copy), encoding='utf-8')
    build() if args.build else verify(ROOT)
