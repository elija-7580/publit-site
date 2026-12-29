"""Check the published variants, including lazy dark images."""
import re
import unittest
from international_home import ROOT, COPY, script


class InternationalHome(unittest.TestCase):
    def test_interactions_current(self):
        self.assertEqual(script(), (ROOT / 'international-trip.js').read_text())

    def test_hubs(self):
        source = (ROOT / 'index.html').read_text()
        for lang in COPY:
            with self.subTest(lang=lang):
                page = (ROOT / lang / 'index.html').read_text()
                self.assertEqual(page.count('<img '), source.count('<img '))
                self.assertEqual(page.count('<h1>'), 1)
                self.assertEqual(page.count('class="stop-text"'), 6)
                ids = re.findall(r'\sid="([^"]+)"', page)
                self.assertEqual(len(ids), len(set(ids)))
                for image in re.findall(r'<img [^>]+>', page):
                    for path in re.findall(r'/assets/[^ "?,]+', image):
                        self.assertTrue((ROOT / path[1:]).is_file(), path)


if __name__ == '__main__':
    unittest.main()
