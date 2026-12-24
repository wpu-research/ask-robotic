# Ogretmen anahtari: disk zamanlama
import json


def zamanla(alg, g):
    bas, q, son = g["baslangic"], g["kuyruk"], g["disk_boyutu"] - 1
    yukari = g["yon"] == "yukari"
    if alg == "FCFS":
        sira = list(q)
        yol = sira
    elif alg == "SSTF":
        kalan, sira, h = set(q), [], bas
        while kalan:
            h = min(kalan, key=lambda c: (abs(c - h), c))
            kalan.remove(h)
            sira.append(h)
        yol = sira
    else:
        on = sorted([c for c in q if (c > bas) == yukari], reverse=not yukari)
        dairesel = alg.startswith("C-")
        geri = sorted([c for c in q if (c > bas) != yukari], reverse=(not yukari) if dairesel else yukari)
        ara = []
        if geri and alg.endswith("SCAN"):
            uc = son if yukari else 0
            ara = [uc, son - uc] if dairesel else [uc]
        sira = on + geri
        yol = on + ara + geri
    hareket, h = 0, bas
    for c in yol:
        hareket += abs(c - h)
        h = c
    return {"sira": sira, "hareket": hareket}


with open("girdi.json") as f:
    g = json.load(f)

with open("cikti.json", "w") as f:
    json.dump({a: zamanla(a, g) for a in ["FCFS", "SSTF", "SCAN", "C-SCAN", "LOOK", "C-LOOK"]}, f, indent=2)
