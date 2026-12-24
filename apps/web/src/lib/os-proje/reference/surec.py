# Ogretmen anahtari: surec yasam dongusu
import json

with open("girdi.json") as f:
    g = json.load(f)

tablo = {1: {"ppid": 0, "program": "init", "olum": None, "bekliyor": None}}
evlat = set()
waitler = []
saat = 0


def sonlandir(pid):
    global saat
    saat += 1
    p = tablo[pid]
    p["olum"], p["bekliyor"] = saat, None
    for k in [k for k, c in tablo.items() if c["ppid"] == pid]:
        tablo[k]["ppid"] = 1
        evlat.add(k)
        if tablo[k]["olum"] is not None:
            del tablo[k]
    ebeveyn = tablo[p["ppid"]]
    if p["ppid"] == 1:
        del tablo[pid]
    elif ebeveyn["bekliyor"] is not None:
        waitler[ebeveyn["bekliyor"]] = pid
        ebeveyn["bekliyor"] = None
        del tablo[pid]


for o in g["olaylar"]:
    pid, op = o["pid"], o["op"]
    if op == "fork":
        tablo[o["cocuk"]] = {"ppid": pid, "program": tablo[pid]["program"], "olum": None, "bekliyor": None}
    elif op == "exec":
        tablo[pid]["program"] = o["program"]
    elif op == "exit":
        sonlandir(pid)
    elif op == "kill":
        h = o["hedef"]
        if h != 1 and h in tablo and tablo[h]["olum"] is None:
            sonlandir(h)
    else:
        cocuklar = [k for k, c in tablo.items() if c["ppid"] == pid]
        zombi = [k for k in cocuklar if tablo[k]["olum"] is not None]
        if zombi:
            k = min(zombi, key=lambda k: tablo[k]["olum"])
            del tablo[k]
            waitler.append(k)
        elif not cocuklar:
            waitler.append(-1)
        else:
            tablo[pid]["bekliyor"] = len(waitler)
            waitler.append(None)

kalan = sorted(k for k in tablo if k != 1)
cikti = {
    "agac": {str(k): tablo[k]["ppid"] for k in kalan},
    "programlar": {str(k): tablo[k]["program"] for k in kalan},
    "zombiler": [k for k in kalan if tablo[k]["olum"] is not None],
    "yetimler": [k for k in kalan if tablo[k]["olum"] is None and k in evlat],
    "evlat_edinilenler": sorted(evlat),
    "waitler": waitler,
}
with open("cikti.json", "w") as f:
    json.dump(cikti, f, indent=2)
