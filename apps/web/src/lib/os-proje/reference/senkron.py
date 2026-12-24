# Ogretmen anahtari: uretici-tuketici iz denetimi
import json
from collections import deque


def izi_incele(kapasite, adimlar):
    sem = {"bos": kapasite, "dolu": 0, "mutex": 1}
    sahip = None
    tampon = deque()
    for a in adimlar:
        kural = None
        islem, kim, s = a["islem"], a["is"], a.get("sem")
        if islem == "wait":
            if sem[s] == 0:
                kural = "R1"
            else:
                sem[s] -= 1
                if s == "mutex":
                    sahip = kim
        elif islem == "signal":
            if s == "mutex" and sahip != kim:
                kural = "R2"
            else:
                sem[s] += 1
                if s == "mutex":
                    sahip = None
        elif sahip != kim:
            kural = "R3"
        elif islem == "koy":
            if len(tampon) >= kapasite:
                kural = "R4"
            else:
                tampon.append(a["oge"])
        elif not tampon:
            kural = "R4"
        else:
            tampon.popleft()
        if kural:
            return {"gecerli": False, "ihlal_adimi": a["adim"], "kural": kural, "tampon": list(tampon)}
    return {"gecerli": True, "ihlal_adimi": None, "kural": None, "tampon": list(tampon)}


with open("girdi.json") as f:
    g = json.load(f)

with open("cikti.json", "w") as f:
    json.dump({"izler": [izi_incele(i["kapasite"], i["adimlar"]) for i in g["izler"]]}, f, indent=2)
