"""YouTube search autocomplete: what people actually type. Use it before writing any title.
Usage: python3 tools/yt_suggest.py "gta 6 impound" ["gta 6 police" ...]   (add -x to also try seed + a..z)"""
import json, re, sys, urllib.parse, urllib.request

def suggest(q):
    url = "https://www.youtube.com/complete/search?client=youtube&ds=yt&hl=en&gl=US&q=" + urllib.parse.quote(q)
    raw = urllib.request.urlopen(url, timeout=10).read().decode("utf-8", "replace")
    data = json.loads(re.search(r"\((.*)\)\s*$", raw, re.S).group(1))
    return [s[0] for s in data[1]]

if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "-x"]
    for seed in args:
        seen = suggest(seed)
        if "-x" in sys.argv:
            for c in "abcdefghijklmnopqrstuvwxyz":
                seen += [s for s in suggest(f"{seed} {c}") if s not in seen]
        print(f"== {seed}")
        for s in seen: print("  ", s)
