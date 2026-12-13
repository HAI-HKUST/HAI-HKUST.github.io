"""Regression contracts for the HAI-HKUST static site."""
import importlib.util
import base64
from hashlib import sha256
import json
from pathlib import Path
import re
import unittest
from unittest.mock import patch
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("hai_build", ROOT / "scripts/build_site.py")
site = importlib.util.module_from_spec(spec)
spec.loader.exec_module(site)


class SiteContracts(unittest.TestCase):
    def test_metadata_and_discovery(self):
        identity = site.site_identity(ROOT)
        urls = []
        for name in site.PAGES:
            source = (ROOT / name).read_text(encoding='utf-8')
            schema_text = re.search(r'<script type="application/ld\+json">(.*?)</script>', source)[1]
            schema = json.loads(schema_text)
            url = site.page_url(identity, name)
            self.assertEqual(schema['url'], url)
            self.assertEqual(schema['@id'], url)
            self.assertEqual(schema['isPartOf']['url'], identity['origin'] + '/')
            digest = base64.b64encode(sha256(schema_text.encode()).digest()).decode()
            self.assertIn("'sha256-" + digest + "'", source)
            self.assertNotIn("'unsafe-inline'", source)
            self.assertNotIn("'unsafe-eval'", source)
            if name != 'talk.html':
                self.assertIn(f'<link rel="canonical" href="{url}">', source)
                urls.append(url)
        generated = site.discovery(ROOT, identity)
        sitemap = ElementTree.fromstring(generated['sitemap.xml'])
        actual = [node.text for node in sitemap.iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
        ids = re.findall(r"^\s+id:\s*'([^']+)'", (ROOT / 'assets/js/talks-data.js').read_text(encoding='utf-8'), re.M)
        self.assertEqual(actual, urls + [identity['origin'] + '/talk.html?id=' + key for key in ids])
        self.assertEqual(len(actual), len(set(actual)))
        self.assertIn('Sitemap: ' + identity['origin'] + '/sitemap.xml', generated['robots.txt'])

    def test_stale_metadata_is_rejected(self):
        path = ROOT / 'team.html'
        read_text = Path.read_text
        with patch.object(Path, 'read_text', lambda file, *args, **kwargs:
                          read_text(file, *args, **kwargs).replace('og:title', 'og:broken')
                          if file == path else read_text(file, *args, **kwargs)):
            with self.assertRaisesRegex(ValueError, 'Stale SEO'):
                site.verify(ROOT)

    def test_pages_assets_translations(self):
        site.verify(ROOT)

    def test_missing_script_image_is_rejected(self):
        image = ROOT / "assets/images/brand/hai-hkust.png"
        is_file = Path.is_file
        with patch.object(Path, "is_file", lambda path: path != image and is_file(path)):
            with self.assertRaisesRegex(ValueError, "Invalid local reference"):
                site.verify(ROOT)

    def test_single_shared_layout(self):
        shared = (ROOT / "assets/js/site.js").read_text(encoding="utf-8")
        self.assertIn("function injectLayout()", shared)
        for name in site.PAGES:
            html = (ROOT / name).read_text(encoding="utf-8")
            with self.subTest(page=name):
                self.assertIn("data-site-header", html)
                self.assertIn("data-site-footer", html)
                self.assertIn("assets/css/site.css", html)
                self.assertIn("assets/js/site.js", html)
                self.assertNotIn('<header class="site-header">', html)

    def test_stable_talk_ids(self):
        data = (ROOT / "assets/js/talks-data.js").read_text(encoding="utf-8")
        ids = re.findall(r"^\s+id:\s*'([^']+)'", data, re.M)
        self.assertGreaterEqual(len(ids), 2)
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(len(re.findall(r"^\s+'zh-Hant':\s*\{", data, re.M)), len(ids))
        self.assertIn("getTalkById", data)
        self.assertIn("talksByStatus", data)

    def test_manifest_icon_versions_come_from_build(self):
        manifest = (ROOT / "assets/favicon/site.webmanifest").read_text(encoding="utf-8")
        self.assertNotRegex(manifest, r"\?v=[\w-]+")
        self.assertIn("web-app-manifest-192x192.png", manifest)

    def test_no_manual_cache_versions(self):
        for page in site.PAGES:
            self.assertNotRegex((ROOT / page).read_text(encoding="utf-8"), r"\?v=[\w-]+")
        for js in (ROOT / "assets/js").glob("*.js"):
            self.assertNotRegex(js.read_text(encoding="utf-8"), r"\?v=[\w-]+")

    def test_community_value_loop_contracts(self):
        i18n_src = (ROOT / "assets/js/i18n.js").read_text(encoding="utf-8")
        forbidden_i18n = re.compile(r"社团|社團|\bclub\b|新家坡|美国香港新加坡", re.I)
        forbidden_html = re.compile(r"社团|社團|\bclub\b|新家坡|<form\b|join\.html", re.I)
        self.assertNotRegex(i18n_src, forbidden_i18n)
        for page in site.PAGES:
            html = (ROOT / page).read_text(encoding="utf-8")
            with self.subTest(page=page):
                self.assertNotRegex(html, forbidden_html)

        home = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertEqual(len(re.findall(r'class="benefit-card\b', home)), 5)
        self.assertIn('id="portals"', home)
        self.assertEqual(len(re.findall(r'class="project-card\b', home)), 4)
        self.assertIn('https://hkust-feiyue.github.io/', home)
        self.assertNotIn('hkust-elpa', home)
        self.assertNotIn('HKUST-GZ-Resume', home)
        self.assertNotIn('UniWAM', home)
        self.assertNotIn('data-counter=', home)
        self.assertIn('id="ecosystem"', home)
        self.assertEqual(len(re.findall(r'class="eco-status"', home)), 4)

        collab = (ROOT / "collaboration.html").read_text(encoding="utf-8")
        for anchor in ('id="showcase-mechanism"', 'id="project-board"', 'id="open-source"', 'id="talk-formats"'):
            self.assertIn(anchor, collab)
        self.assertNotIn('id="featured-projects"', collab)
        self.assertNotIn('hkust-elpa', collab)
        self.assertNotIn('HKUST-GZ-Resume', collab)

        events = (ROOT / "events.html").read_text(encoding="utf-8")
        self.assertIn('data-talks-list="upcoming"', events)
        self.assertIn('id="event-formats"', events)
        self.assertNotIn('UniWAM', events)
        self.assertEqual(len(re.findall(r'class="feature-card\b', events)), 4)

        team = (ROOT / "team.html").read_text(encoding="utf-8")
        self.assertEqual(len(re.findall(r'class="benefit-card"', team)), 5)
        self.assertEqual(len(re.findall(r'class="recruit-perk"', team)), 4)


if __name__ == "__main__":
    unittest.main()
