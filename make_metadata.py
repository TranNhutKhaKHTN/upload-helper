"""Generate upload metadata (title, description, hashtags) for every video from the scripts.

Outputs:
  extension/videos.json  - bundled into the Chrome extension
  videos.csv             - for manual posting (Facebook, other tools)
"""
import csv, json, pathlib, re

HERE = pathlib.Path(__file__).parent
WORK = HERE.parent / "_work"
TAGS = ["#tamlinh", "#tâmlinh", "#kiêngkỵ", "#dângian", "#chuyệnma", "#shorts"]


def sentence_case(s):
    s = " ".join(s.split()).lower()
    return s[:1].upper() + s[1:]


TOPIC = "Tâm Linh Dân Gian"
TITLE_TAGS = ["#tamlinh", "#kiengky", "#shorts"]


def make_title(question):
    """<tiêu đề> | <Chủ đề> <hashtag> — drop trailing tags if over YouTube's 100-char limit."""
    tags = list(TITLE_TAGS)
    while True:
        t = f"{question} | {TOPIC} {' '.join(tags)}".strip()
        if len(t) <= 100 or not tags:
            return t[:100]
        tags.pop(-2 if len(tags) > 1 else -1)  # keep #shorts as long as possible


def load_topics():
    topics = []
    for name in ("topics.json", "topics_anim.json"):
        p = WORK / name
        if p.exists():
            topics += json.loads(p.read_text(encoding="utf-8"))
    return sorted(topics, key=lambda t: t["slug"])


def build(t):
    title = sentence_case(" ".join(x for x in t["title"] if x))
    sentences = re.split(r"(?<=[.?!])\s+", t["text"].strip())
    hook = " ".join(sentences[:2])
    closing = next((s for s in reversed(sentences) if s.lower().startswith(("vì vậy", "dù tin"))), sentences[-1])
    desc = f"{hook}\n\n{closing}\n\n👻 Theo dõi để nghe thêm những điều kiêng kỵ trong tâm linh dân gian Việt Nam.\n\n{' '.join(TAGS)}"
    return {
        "slug": t["slug"],
        "file": f"{t['slug']}.mp4",
        "title": make_title(title),
        "description": desc[:4900],
        "hashtags": " ".join(TAGS),
    }


def main():
    items = [build(t) for t in load_topics()]
    ext = HERE / "extension" / "videos.json"
    ext.write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
    with open(HERE / "videos.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=["file", "title", "description", "hashtags"], extrasaction="ignore")
        w.writeheader(); w.writerows(items)
    print(f"{len(items)} videos -> {ext.relative_to(HERE)} + videos.csv")


if __name__ == "__main__":
    main()
