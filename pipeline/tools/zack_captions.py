#!/usr/bin/env python3
"""Make the Zack D. Films engine's CAPTIONS (1-3 words each) from our script + aligned cues.

usage: python3 zack_captions.py script.json cues.json [tail_seconds]

Uses each chunk's "show" text (digits, punctuation) and the chunk's time span from cues.json
(written by align.py), splits the chunk into 1-3 word captions at natural breaks and shares the
chunk's time between them by text length. Prints CAPTIONS and DURATION to paste into src/shots.js.
"""
import json, re, sys

SMALL = {'a', 'an', 'the', 'at', 'to', 'of', 'in', 'on', 'and', 'or', 'but', 'for', 'with', 'by', 'it', 'is', 'as', 'so'}


def groups(words, maxw=3, maxc=18):
    out, cur = [], []
    for i, w in enumerate(words):
        cur.append(w)
        text = ' '.join(cur)
        stop = re.search(r'[.,?!;:]$', w)
        dangling = w.lower() in SMALL and i + 1 < len(words)
        if stop or ((len(cur) >= maxw or len(text) >= maxc) and not dangling):
            out.append(cur); cur = []
    if cur:
        out.append(cur)
    return out


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    sc = json.load(open(sys.argv[1])); cues = json.load(open(sys.argv[2]))
    tail = float(sys.argv[3]) if len(sys.argv) > 3 else 5.0
    chunks = sc['chunks']
    if len(chunks) != len(cues):
        sys.exit(f'{len(chunks)} chunks but {len(cues)} cues: run align.py on this script first')
    print('export const CAPTIONS = [')
    for i, (ch, cu) in enumerate(zip(chunks, cues)):
        gs = groups(ch['show'].split())
        lens = [len(' '.join(g)) + 2 for g in gs]; tot = sum(lens); t = cu['t0']
        for j, g in enumerate(gs):
            text = re.sub(r'[.,;:]+$', '', ' '.join(g)).replace("'", "\\'")
            last = i == len(chunks) - 1 and j == len(gs) - 1
            end = f", {cu['t1'] + .3:.2f}" if last else ''
            print(f"  [{t:.2f}, '{text}'{end}],")
            t += (cu['t1'] - cu['t0']) * lens[j] / tot
    print('];')
    print(f"export const DURATION = {cues[-1]['t1'] + tail:.2f};")


if __name__ == '__main__':
    main()
