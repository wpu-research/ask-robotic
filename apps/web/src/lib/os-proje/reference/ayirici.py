# Ogretmen anahtari: first / best / worst fit ve buddy
import json


def benzet(strateji, g):
    toplam = g["yigin_boyutu"]
    bos = {0: toplam}  # adres -> boyut
    canli = {}
    adresler = []
    for o in g["islemler"]:
        if o["op"] == "malloc":
            boy = o["boyut"]
            if strateji == "buddy":
                boy = g["min_blok"]
                while boy < o["boyut"]:
                    boy *= 2
            uygun = sorted(a for a, b in bos.items() if b >= boy)
            if not uygun:
                adresler.append(None)
                continue
            if strateji == "first":
                a = uygun[0]
            elif strateji == "worst":
                a = max(uygun, key=lambda x: (bos[x], -x))
            else:
                a = min(uygun, key=lambda x: (bos[x], x))
            b = bos.pop(a)
            if strateji == "buddy":
                while b > boy:
                    b //= 2
                    bos[a + b] = b
            elif b > boy:
                bos[a + boy] = b - boy
            canli[o["id"]] = (a, boy, o["boyut"])
            adresler.append(a)
        elif o["id"] in canli:
            a, boy, _ = canli.pop(o["id"])
            if strateji == "buddy":
                while boy < toplam and bos.get(a ^ boy) == boy:
                    del bos[a ^ boy]
                    a = min(a, a ^ boy)
                    boy *= 2
                bos[a] = boy
            else:
                if a + boy in bos:
                    boy += bos.pop(a + boy)
                onceki = next((x for x, y in bos.items() if x + y == a), None)
                if onceki is not None:
                    a, boy = onceki, boy + bos[onceki]
                bos[a] = boy
    serbest = sum(bos.values())
    return {
        "adresler": adresler,
        "bos_liste": [[a, bos[a]] for a in sorted(bos)],
        "ic_parcalanma": sum(boy - istek for _, boy, istek in canli.values()),
        "dis_parcalanma": 1 - max(bos.values()) / serbest if serbest else 0,
    }


with open("girdi.json") as f:
    g = json.load(f)

with open("cikti.json", "w") as f:
    json.dump({s: benzet(s, g) for s in ["first", "best", "worst", "buddy"]}, f, indent=2)
