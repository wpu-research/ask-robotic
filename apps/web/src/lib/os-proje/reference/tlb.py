# Ogretmen anahtari: iki seviyeli sayfa tablosu + LRU TLB
import json
from collections import OrderedDict

with open("girdi.json") as f:
    g = json.load(f)

boyut = g["sayfa_boyutu"]
tlb = OrderedDict()
isabet = 0
sonuc = []
for adres in g["adresler"]:
    vpn, ofset = divmod(adres, boyut)
    p1, p2 = divmod(vpn, 2 ** g["p2_bit"])
    cerceve = g["sayfa_tablosu"].get(str(p1), {}).get(str(p2))
    if vpn in tlb:
        isabet += 1
        tlb.move_to_end(vpn)
    elif cerceve is not None:
        tlb[vpn] = cerceve
        if len(tlb) > g["tlb_boyutu"]:
            tlb.popitem(last=False)
    sonuc.append("fault" if cerceve is None else cerceve * boyut + ofset)

with open("cikti.json", "w") as f:
    json.dump({"adresler": sonuc, "tlb_isabet": isabet}, f, indent=2)
