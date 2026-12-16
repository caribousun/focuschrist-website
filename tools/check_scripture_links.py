"""Check newly introduced/edited scripture links; keep legacy findings separate."""
import argparse
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import subprocess


class Links(HTMLParser):
    def __init__(self, markup):
        super().__init__(convert_charrefs=True)
        self.links, self.anchor = [], None
        self.feed(markup)
        self.close()

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == "a" and attrs.get("href"):
            self.anchor = [attrs["href"], [], self.getpos()[0]]
        if attrs.get("data-detail-source") and attrs.get("data-detail-source-label"):
            self.links.append((attrs["data-detail-source"], attrs["data-detail-source-label"], self.getpos()[0]))
        if tag == "img" and self.anchor and attrs.get("alt"):
            self.anchor[1].append(attrs["alt"])

    def handle_data(self, data):
        if self.anchor:
            self.anchor[1].append(data)

    def handle_endtag(self, tag):
        if tag == "a" and self.anchor:
            url, parts, line = self.anchor
            self.links.append((url, "".join(parts), line))
            self.anchor = None


def git(*parts, allow_missing=False):
    result = subprocess.run(["git", *parts], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if not allow_missing:
        result.check_returncode()
    return result.stdout.decode("utf-8") if result.returncode == 0 else ""


def entries(markup):
    for url, label, line in Links(markup).links:
        if url.startswith(("https://www.churchofjesuschrist.org/study/scriptures/",
                           "https://churchofjesuschrist.org/study/scriptures/")):
            yield url, " ".join(label.split()), line


def changed(base, head):
    paths = git("diff", "--diff-filter=ACMRT", "--name-only", "-z", base, head, "--", "*.html")
    for filename in sorted(filter(None, paths.split("\0"))):
        old = Counter((u, label) for u, label, _ in entries(git("show", f"{base}:{filename}", allow_missing=True)))
        for url, label, line in entries(git("show", f"{head}:{filename}")):
            if old[url, label]:
                old[url, label] -= 1
            else:
                yield {"path": filename, "line": line, "href": url, "label": label}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", required=True)
    parser.add_argument("--head", default="HEAD")
    args = parser.parse_args()
    for rev in (args.base, args.head):
        git("rev-parse", "--verify", f"{rev}^{{commit}}")
    rows = list(changed(args.base, args.head))
    js = Path(__file__).with_suffix(".cjs")
    subprocess.run(["node", str(js)], input=json.dumps(rows), encoding="utf-8", check=True)


if __name__ == "__main__":
    main()
