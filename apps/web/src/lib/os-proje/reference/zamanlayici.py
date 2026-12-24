# Ogretmen anahtari: CPU zamanlayici
import json
from collections import deque


def bitisler(alg, s, q):
    n = len(s)
    kalan = [p["sure"] for p in s]
    bitis = [None] * n
    t = 0
    if alg == "RR":
        bekleyen = deque(sorted(range(n), key=lambda i: (s[i]["gelis"], i)))
        kuyruk = deque()

        def gelenler():
            while bekleyen and s[bekleyen[0]]["gelis"] <= t:
                kuyruk.append(bekleyen.popleft())

        gelenler()
        while None in bitis:
            if not kuyruk:
                t += 1
                gelenler()
                continue
            i = kuyruk.popleft()
            calis = min(q, kalan[i])
            t += calis
            kalan[i] -= calis
            gelenler()
            if kalan[i]:
                kuyruk.append(i)
            else:
                bitis[i] = t
        return bitis
    while None in bitis:
        hazir = [i for i in range(n) if bitis[i] is None and s[i]["gelis"] <= t]
        if not hazir:
            t += 1
            continue
        olcut = {"FCFS": lambda i: s[i]["gelis"], "SJF": lambda i: s[i]["sure"],
                 "SRTF": lambda i: kalan[i], "ONCELIK": lambda i: s[i]["oncelik"]}[alg]
        i = min(hazir, key=lambda i: (olcut(i), s[i]["gelis"], i))
        calis = 1 if alg == "SRTF" else kalan[i]
        t += calis
        kalan[i] -= calis
        if not kalan[i]:
            bitis[i] = t
    return bitis


with open("girdi.json") as f:
    g = json.load(f)

cikti = {}
for alg in ["FCFS", "SJF", "SRTF", "RR", "ONCELIK"]:
    tablo = {}
    for p, b in zip(g["surecler"], bitisler(alg, g["surecler"], g["kuantum"])):
        tablo[p["id"]] = {"bitis": b, "bekleme": b - p["gelis"] - p["sure"], "donus": b - p["gelis"]}
    cikti[alg] = {"surecler": tablo,
                  "ort_bekleme": sum(v["bekleme"] for v in tablo.values()) / len(tablo),
                  "ort_donus": sum(v["donus"] for v in tablo.values()) / len(tablo)}

with open("cikti.json", "w") as f:
    json.dump(cikti, f, indent=2)
