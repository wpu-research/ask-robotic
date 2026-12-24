# Ogretmen anahtari: Banker algoritmasi
import json


def kucuk_esit(a, b):
    return all(x <= y for x, y in zip(a, b))


def guvenlik(alloc, need, available):
    work = list(available)
    sira = []
    while True:
        aday = next((i for i in range(len(alloc)) if i not in sira and kucuk_esit(need[i], work)), None)
        if aday is None:
            break
        sira.append(aday)
        work = [w + a for w, a in zip(work, alloc[aday])]
    ok = len(sira) == len(alloc)
    return ok, sira if ok else []


with open("girdi.json") as f:
    g = json.load(f)

need = [[m - a for m, a in zip(mr, ar)] for mr, ar in zip(g["max"], g["allocation"])]
guvenli, sira = guvenlik(g["allocation"], need, g["available"])

alloc = [list(r) for r in g["allocation"]]
kalan = [list(r) for r in need]
av = list(g["available"])
kararlar = []
for q in g["istekler"]:
    s, istek = q["surec"], q["istek"]
    if not (kucuk_esit(istek, kalan[s]) and kucuk_esit(istek, av)):
        kararlar.append("ret")
        continue
    a2 = [list(r) for r in alloc]
    n2 = [list(r) for r in kalan]
    a2[s] = [x + y for x, y in zip(a2[s], istek)]
    n2[s] = [x - y for x, y in zip(n2[s], istek)]
    av2 = [x - y for x, y in zip(av, istek)]
    if guvenlik(a2, n2, av2)[0]:
        alloc, kalan, av = a2, n2, av2
        kararlar.append("kabul")
    else:
        kararlar.append("ret")

ek = []
for vektor in g["ek_durumlar"]:
    ok, s = guvenlik(g["allocation"], need, vektor)
    ek.append({"guvenli": ok, "sira": s})

with open("cikti.json", "w") as f:
    json.dump({"need": need, "guvenli": guvenli, "guvenli_sira": sira, "istekler": kararlar, "ek_durumlar": ek}, f, indent=2)
