# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Prevent unreviewed expansion of the indexable URL inventory.

Existing URLs are a freeze baseline, not a quality endorsement. A removed URL
may be restored only if it remains in the reviewed inventory. Keep additions
small and explicitly reviewed; never regenerate the inventory automatically.
"""
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"


def sitemap_urls(xml):
    root = ET.fromstring(xml)
    if root.tag != NS + "urlset":
        raise ValueError("Expected sitemap urlset")
    urls = []
    for entry in root:
        if entry.tag != NS + "url":
            raise ValueError("Unexpected sitemap entry")
        locations = entry.findall(NS + "loc")
        if len(locations) != 1 or not locations[0].text:
            raise ValueError("Each sitemap entry requires exactly one loc")
        urls.append(locations[0].text.strip())
    if not urls or len(urls) != len(set(urls)):
        raise ValueError("Empty sitemap or duplicate URLs")
    return set(urls)


def validate(xml, reviewed):
    approved = {line.strip() for line in reviewed.splitlines()
                if line.strip() and not line.startswith("#")}
    if not approved:
        raise ValueError("Empty reviewed URL inventory")
    return sorted(sitemap_urls(xml) - approved)


def main():
    try:
        extra = validate((ROOT / "sitemap.xml").read_text(),
                         (ROOT / "tools/seo-index-inventory.txt").read_text())
    except (OSError, ValueError, ET.ParseError) as error:
        sys.exit(f"SEO index guard: {error}")
    if extra:
        print("SEO index guard: unreviewed URLs; no automatic expansion:", file=sys.stderr)
        for url in extra[:30]:
            print(f"  {url}", file=sys.stderr)
        sys.exit(f"{len(extra)} unreviewed URLs. Obtain explicit owner approval and verify user value, sources, language and live functionality before updating the inventory.")
    print("SEO index guard: no unreviewed sitemap additions.")


if __name__ == "__main__":
    main()
