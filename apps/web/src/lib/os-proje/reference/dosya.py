# Ogretmen anahtari: blok ayirici (bitisik / bagli / indeksli)
import json
from math import ceil

with open("girdi.json") as f:
    g = json.load(f)

N, B, tur = g["blok_sayisi"], g["blok_boyutu"], g["ayirma"]
harita = [None] * N
dosyalar = {}
basarisiz = []


def en_kucuk(n):
    bos = [i for i in range(N) if harita[i] is None]
    return bos[:n] if len(bos) >= n else None


def bitisik_yer(n):
    for s in range(N - n + 1):
        if all(harita[i] is None for i in range(s, s + n)):
            return list(range(s, s + n))
    return None


def isaretle(bloklar, ad):
    for b in bloklar:
        harita[b] = ad


for no, o in enumerate(g["islemler"], 1):
    op, ad = o["op"], o["ad"]
    d = dosyalar.get(ad)
    if (op == "create") == (d is not None):
        basarisiz.append(no)
        continue
    if op == "create":
        n = ceil(o["boyut"] / B)
        yer = bitisik_yer(n) if tur == "bitisik" else en_kucuk(n + (tur == "indeksli"))
        if yer is None:
            basarisiz.append(no)
            continue
        isaretle(yer, ad)
        d = {"boyut": o["boyut"], "bloklar": yer}
        if tur == "indeksli":
            d["indeks"], d["bloklar"] = yer[0], yer[1:]
        dosyalar[ad] = d
    elif op == "delete":
        isaretle(d["bloklar"], None)
        if "indeks" in d:
            harita[d["indeks"]] = None
        del dosyalar[ad]
    else:
        boyut = d["boyut"] + o["boyut"]
        ek = ceil(boyut / B) - len(d["bloklar"])
        if ek > 0:
            if tur == "bitisik":
                ardi = list(range(d["bloklar"][-1] + 1, d["bloklar"][-1] + 1 + ek))
                if all(i < N and harita[i] is None for i in ardi):
                    d["bloklar"] = d["bloklar"] + ardi
                else:
                    isaretle(d["bloklar"], None)
                    yeni = bitisik_yer(ceil(boyut / B))
                    if yeni is None:
                        isaretle(d["bloklar"], ad)
                        basarisiz.append(no)
                        continue
                    d["bloklar"] = yeni
            else:
                yer = en_kucuk(ek)
                if yer is None:
                    basarisiz.append(no)
                    continue
                d["bloklar"] = d["bloklar"] + yer
            isaretle(d["bloklar"], ad)
        d["boyut"] = boyut

bos = harita.count(None)
en_uzun = simdiki = 0
for b in harita:
    simdiki = simdiki + 1 if b is None else 0
    en_uzun = max(en_uzun, simdiki)

cikti = {
    "dosyalar": {ad: {k: v for k, v in d.items() if k != "boyut"} for ad, d in dosyalar.items()},
    "harita": harita,
    "bos_blok": bos,
    "basarisiz": basarisiz,
    "dis_parcalanma": 1 - en_uzun / bos if bos else 0,
}
with open("cikti.json", "w") as f:
    json.dump(cikti, f, indent=2)
