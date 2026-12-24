# Ogretmen anahtari: sayfa degistirme
import json


def fifo_lru(ref, n, lru):
    bellek, hata = [], 0
    for p in ref:
        if p in bellek:
            if lru:
                bellek.remove(p)
                bellek.append(p)
            continue
        hata += 1
        if len(bellek) == n:
            bellek.pop(0)
        bellek.append(p)
    return hata


def opt(ref, n):
    bellek, hata = set(), 0
    for i, p in enumerate(ref):
        if p in bellek:
            continue
        hata += 1
        if len(bellek) == n:
            kalan = ref[i + 1:]
            bellek.remove(max(sorted(bellek), key=lambda s: kalan.index(s) if s in kalan else len(ref)))
        bellek.add(p)
    return hata


def clock(ref, n):
    yuva, bit, ibre, hata = [None] * n, [0] * n, 0, 0
    for p in ref:
        if p in yuva:
            bit[yuva.index(p)] = 1
            continue
        hata += 1
        while bit[ibre]:
            bit[ibre] = 0
            ibre = (ibre + 1) % n
        yuva[ibre], bit[ibre] = p, 1
        ibre = (ibre + 1) % n
    return hata


with open("girdi.json") as f:
    g = json.load(f)
ref, cerceveler = g["referans"], g["cerceveler"]

cikti = {
    "FIFO": {str(n): fifo_lru(ref, n, False) for n in cerceveler},
    "LRU": {str(n): fifo_lru(ref, n, True) for n in cerceveler},
    "OPT": {str(n): opt(ref, n) for n in cerceveler},
    "CLOCK": {str(n): clock(ref, n) for n in cerceveler},
}
cikti["belady"] = any(a < b and cikti["FIFO"][str(b)] > cikti["FIFO"][str(a)] for a in cerceveler for b in cerceveler)

with open("cikti.json", "w") as f:
    json.dump(cikti, f, indent=2)
