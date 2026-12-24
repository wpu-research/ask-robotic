# Ogretmen anahtari: zamanlayici kesmesi + baglam degistirme
import json
from collections import deque

with open("girdi.json") as f:
    g = json.load(f)

surecler = [{"id": p["id"], "patlama": list(p["patlamalar"]), "uyan": p["gelis"], "bitis": None} for p in g["surecler"]]
kuyruk = deque()
birimler = []  # her zaman biriminin etiketi
calisan = gecis = son = None
kalan_gecis = kullanilan = baglam = t = 0

while True:
    for p in surecler:
        if p["uyan"] == t:
            kuyruk.append(p)
            p["uyan"] = None
    if calisan and calisan["patlama"][0] == 0:
        calisan["patlama"].pop(0)
        if calisan["patlama"]:
            calisan["uyan"] = t + calisan["patlama"].pop(0)
        else:
            calisan["bitis"] = t
        calisan = None
    elif calisan and kullanilan == g["dilim"]:
        if kuyruk:
            kuyruk.append(calisan)
            calisan = None
        else:
            kullanilan = 0
    if all(p["bitis"] is not None for p in surecler):
        break
    if not calisan and not gecis and kuyruk:
        p = kuyruk.popleft()
        if p is not son:
            gecis, kalan_gecis = p, g["baglam_maliyeti"]
            baglam += 1
        else:
            calisan, kullanilan = p, 0
    if gecis and kalan_gecis == 0:
        calisan = son = gecis
        gecis, kullanilan = None, 0
    if gecis:
        birimler.append("CS")
        kalan_gecis -= 1
    elif calisan:
        birimler.append(calisan["id"])
        calisan["patlama"][0] -= 1
        kullanilan += 1
    else:
        birimler.append("IDLE")
    t += 1

gantt = []
for i, etiket in enumerate(birimler):
    if gantt and gantt[-1][0] == etiket:
        gantt[-1][2] = i + 1
    else:
        gantt.append([etiket, i, i + 1])

cikti = {
    "gantt": gantt,
    "baglam_sayisi": baglam,
    "toplam_sure": t,
    "cpu_kullanim": sum(1 for e in birimler if e not in ("CS", "IDLE")) / t,
    "bitis": {p["id"]: p["bitis"] for p in surecler},
}
with open("cikti.json", "w") as f:
    json.dump(cikti, f, indent=2)
