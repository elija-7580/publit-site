# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
import unittest
from seo_index_guard import validate

def sitemap(*urls):
    return '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join(
        '<url><loc>' + url + '</loc></url>' for url in urls) + '</urlset>'

class GuardTests(unittest.TestCase):
    def setUp(self):
        self.home = "https://publit.eu/"
        self.route = "https://publit.eu/routes/example/"
        self.reviewed = "# freeze baseline\n" + self.home + "\n" + self.route

    def test_existing(self):
        self.assertEqual(validate(sitemap(self.home, self.route), self.reviewed), [])

    def test_removal(self):
        self.assertEqual(validate(sitemap(self.home), self.reviewed), [])

    def test_new(self):
        new = "https://publit.eu/keyword-variant/"
        self.assertEqual(validate(sitemap(self.home, new), self.reviewed), [new])

    def test_duplicates(self):
        with self.assertRaises(ValueError):
            validate(sitemap(self.home, self.home), self.reviewed)

    def test_empty(self):
        with self.assertRaises(ValueError):
            validate(sitemap(), self.reviewed)

    def test_invalid_root(self):
        with self.assertRaises(ValueError):
            validate("<invalid />", self.reviewed)

if __name__ == "__main__":
    unittest.main()
