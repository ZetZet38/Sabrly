"""Türkische Hausküche: gerechnet aus üblichen Familienrezepten in Gramm (Quellen: slimfit.net, ye-mek.net, diyetkolik.com, nefisyemektarifleri.com, Dezember 2026).
Zeile: Kennung | Name | Deutsch | Suchwörter | Zutaten in g (ganzer Topf, roh) | Gewicht fertig | Portionen | veröffentlichte kcal je 100 g von-bis
Fleisch ist roh angegeben, Wasser steckt im Fertiggewicht. Zugegebenes Öl und Butter rechnet bauen.py ein Viertel höher.
Bei sehr öligen Vorlagen steht hier schon die mittlere Menge, damit nicht doppelt aufgeschlagen wird."""
HAUS = """
mercimek | Mercimek çorbası | Linsensuppe | corbasi corba suppe rote linsen kirmizi | linse_r 180, butter 28, zwiebel 150, mehl 15, salz 12 | 1250 | klein=200, normal=300, groß=400 | 46-90
ezogelin | Ezogelin çorbası | Linsensuppe mit Bulgur und Reis | corbasi corba suppe | linse_r 150, bulgur 40, reis 30, zwiebel 100, butter 25, olivenoel 14, mark 32, salz 18 | 2000 | klein=200, normal=300, groß=400 | 45-65
tarhana | Tarhana çorbası | Suppe aus Joghurt und Weizen | corbasi corba suppe | tarhana 60, butter 14, olivenoel 13, mark 20, salz 5 | 1050 | klein=200, normal=300, groß=400 | 33-55
yayla | Yayla çorbası | Joghurtsuppe mit Reis und Minze | corbasi corba suppe yogurt | joghurt 400, reis 80, ei 50, mehl 25, butter 25, salz 16 | 1800 | klein=200, normal=300, groß=400 | 45-60
iskembe | İşkembe çorbası | Kuttelsuppe | corbasi corba suppe pansen iskembe | kutteln 900, butter 30, mehl 25, ei 36, joghurt 30, zwiebel 40, salz 18 | 2000 | klein=200, normal=300, groß=400 | 45-70
tavuk-corba | Tavuk çorbası | Hühnersuppe mit Nudeln | corbasi corba suppe suyu sehriye | hahn_b 250, nudeln 60, karotte 60, butter 15, zitrone 20, salz 18 | 2000 | klein=200, normal=300, groß=400 | 30-45
yesil-corba | Yeşil mercimek çorbası | Suppe aus grünen Linsen | corbasi corba suppe yesil | linse 180, bulgur 30, zwiebel 100, karotte 60, mark 16, olivenoel 20, salz 18 | 2000 | klein=200, normal=300, groß=400 | 45-60
kuru-fasulye | Kuru fasulye | Weiße Bohnen mit Fleisch | bohneneintopf bohnen etli | bohne_g 900, rind_g 300, oel 50, butter 14, mark 30, zwiebel 100, salz 16 | 1950 | klein=200, normal=300, groß=400 | 114-135
kuru-ohne | Kuru fasulye ohne Fleisch | Weiße Bohnen in Tomatensoße | bohneneintopf bohnen etsiz vegetarisch | bohne_g 800, oel 45, butter 14, mark 35, zwiebel 120, salz 15 | 1750 | klein=200, normal=300, groß=400 | 80-125
nohut | Nohut yemeği | Kichererbsen mit Fleisch | nohut yemegi kichererbseneintopf etli | kicher 420, rind_g 250, zwiebel 150, mark 48, oel 40, butter 20, salz 17 | 2000 | klein=200, normal=300, groß=400 | 116-158
mercimek-yemek | Yeşil mercimek yemeği | Grüner Linseneintopf | yesil yemegi linsen | linse 300, bulgur 50, zwiebel 150, mark 32, oel 40, salz 14 | 1600 | klein=200, normal=300, groß=400 | 95-120
barbunya | Zeytinyağlı barbunya | Borlottibohnen in Olivenöl, kalt | zeytinyagli pilaki bohnen | bohne_g 660, zwiebel 150, karotte 100, kartoffel 150, tomate 150, olivenoel 80, zucker 5, salz 13 | 1500 | normal=200, groß=300 | 120-145
taze-fasulye | Taze fasulye | Grüne Bohnen in Olivenöl | zeytinyagli zeytinyağlı bohnen | bohnen_gr 500, olivenoel 60, zwiebel 150, tomate 200, zucker 4, salz 7 | 870 | klein=150, normal=230, groß=330 | 60-134
taze-etli | Etli taze fasulye | Grüne Bohnen mit Fleisch | bohnen rind | bohnen_gr 700, rind_g 300, oel 40, zwiebel 150, tomate 250, mark 20, salz 12 | 1400 | klein=200, normal=300, groß=400 | 70-110
bamya | Bamya | Okra-Eintopf | okraschoten | okra 500, tomate 250, zwiebel 110, paprika 80, olivenoel 60, zitrone 15, salz 8 | 1000 | klein=150, normal=230, groß=330 | 43-114
turlu | Türlü | Gemüseeintopf mit Fleisch | tuerlue türlü eintopf | rind_g 300, aubergine 250, zucchini 200, kartoffel 250, bohnen_gr 200, paprika 100, tomate 250, zwiebel 120, mark 16, oel 50, salz 15 | 1800 | klein=200, normal=300, groß=400 | 74-95
ispanak | Ispanak yemeği | Spinat mit Hackfleisch und Reis | ispanak yemegi | spinat 1000, hack 200, reis 50, zwiebel 150, mark 16, oel 35, salz 11 | 1300 | klein=150, normal=250, groß=350 | 74-100
musakka | Patlıcan musakka | Auberginen mit Hackfleisch | patlican moussaka | aubergine 1000, hack 300, zwiebel 150, tomate 250, paprika 80, oel 105, salz 14 | 1600 | klein=200, normal=300, groß=400 | 110-140
karniyarik | Karnıyarık | Gefüllte Aubergine mit Hack | karniyarik patlican | aubergine 1200, hack 300, zwiebel 150, tomate 250, paprika 80, mark 16, oel 125, salz 15 | 1800 | Stück=220, 2 Stück=440 | 99-136
imam | İmam bayıldı | Gefüllte Aubergine mit Zwiebeln, kalt | imam bayildi patlican | aubergine 900, zwiebel 300, tomate 250, paprika 60, olivenoel 75, zucker 12, salz 10 | 1200 | Stück=280 | 80-105
biber-dolma | Etli biber dolması | Paprika mit Hack und Reis | dolmasi dolma gefüllte paprika | paprika 1200, hack 300, reis 185, zwiebel 150, tomate 240, mark 40, olivenoel 35, salz 18 | 2150 | Stück=130, 2 Stück=260, 3 Stück=390 | 79-105
biber-dolma-z | Zeytinyağlı biber dolması | Paprika mit Reis, kalt | zeytinyagli dolmasi dolma gefüllte paprika | paprika 700, reis 250, zwiebel 250, olivenoel 90, rosine 20, walnuss 20, salz 12 | 1500 | Stück=100, 2 Stück=200, 3 Stück=300 | 135-176
kabak-dolma | Kabak dolması | Zucchini mit Hack und Reis | dolmasi dolma gefüllte zucchini | zucchini 1200, hack 300, reis 160, zwiebel 150, tomate 200, mark 30, oel 35, salz 17 | 2000 | Stück=130, 2 Stück=260, 3 Stück=390 | 75-105
sarma | Yaprak sarma | Weinblätter mit Reis, kalt | zeytinyagli zeytinyağlı dolma sarmasi gefüllte weinblätter | weinblatt 250, reis 350, zwiebel 300, olivenoel 115, rosine 20, walnuss 20, zucker 10, zitrone 40, salz 6 | 1450 | Stück=22, 6 Stück=130, 10 Stück=220 | 160-210
sarma-etli | Etli yaprak sarma | Weinblätter mit Hack, warm | dolma sarmasi gefüllte weinblätter | weinblatt 250, hack 300, reis 200, zwiebel 100, mark 16, butter 30, salz 7 | 1400 | Stück=25, 6 Stück=150, 10 Stück=250 | 110-150
lahana | Lahana sarması | Kohlrouladen mit Hack und Reis | sarmasi dolma krautwickel kohl | kohl 1200, hack 300, reis 185, zwiebel 150, mark 40, butter 40, salz 18 | 2050 | Stück=50, 4 Stück=200, 6 Stück=300 | 58-110
pirasa | Zeytinyağlı pırasa | Lauch in Olivenöl | zeytinyagli pirasa porree | lauch 900, karotte 150, reis 40, olivenoel 60, zitrone 20, zucker 5, salz 9 | 1200 | normal=200, groß=300 | 90-118
patates | Patates yemeği | Kartoffeleintopf mit Tomate | patates yemegi | kartoffel 900, zwiebel 150, mark 32, oel 40, salz 11 | 1300 | klein=200, normal=300, groß=400 | 80-100
mucver | Mücver | Zucchinipuffer, gebraten | muecver kabak | zucchini 700, ei 150, mehl 120, feta 100, zwiebel 100, oel 65, salz 7 | 1000 | Stück=45, 3 Stück=135 | 150-200
kizartma | Kızartma | Gebratenes Gemüse mit Joghurt | kizartma patlican biber karisik | aubergine 500, zucchini 300, paprika 200, kartoffel 300, oel 100, joghurt 250, knob 6, tomate 150, salz 9 | 1350 | klein=150, normal=250, groß=350 | 80-140
kuru-kofte | Kuru köfte | Gebratene Frikadellen | koefte kofte anne köftesi | hack 500, ei 50, zwiebel 130, weissbrot 60, oel 30, salz 9 | 640 | Stück=30, 5 Stück=150 | 215-290
izgara-kofte | Izgara köfte | Gegrillte Köfte | koefte kofte frikadellen | hack 500, zwiebel 100, weissbrot 55, ei 50, salz 9 | 560 | Stück=30, 5 Stück=150 | 200-255
kadinbudu | Kadınbudu köfte | Panierte Frikadellen mit Reis | kadinbudu koefte kofte | hack 500, reis 100, zwiebel 80, ei 100, mehl 40, oel 65, salz 11 | 930 | Stück=70, 3 Stück=210 | 230-282
izmir | İzmir köfte | Köfte mit Kartoffeln in Tomatensoße | koefte kofte | hack 500, ei 50, zwiebel 110, weissbrot 30, kartoffel 450, tomate 250, paprika 60, butter 14, oel 40, mark 20, salz 14 | 1650 | klein=220, normal=330, groß=450 | 97-150
sulu-kofte | Sulu köfte | Fleischbällchen in Brühe mit Kartoffeln | eksili ekşili terbiyeli koefte kofte | hack 300, zwiebel 200, ei 50, kartoffel 600, reis 45, mark 25, oel 40, karotte 100, salz 18 | 2100 | klein=250, normal=380, groß=500 | 70-100
icli-kofte | İçli köfte | Gefüllte Bulgurklöße, gekocht | icli koefte kofte | bulgur 360, griess 85, mehl 60, hack 350, zwiebel 400, oel 45, butter 40, mark 20, ei 50, salz 17 | 1700 | Stück=70, 3 Stück=210 | 200-245
icli-frit | İçli köfte, frittiert | Gefüllte Bulgurklöße | icli koefte kofte kizarmis | bulgur 360, griess 85, mehl 60, hack 350, zwiebel 400, oel 135, butter 40, mark 20, ei 50, salz 17 | 1700 | Stück=70, 3 Stück=210 | 240-310
kisir | Kısır | Bulgursalat | kisir salat | bulgur 300, mark 48, tomate 150, zwiebel 60, petersilie 80, olivenoel 60, granat 40, zitrone 30, salz 10 | 1100 | klein=100, normal=180, groß=280 | 150-175
mercimek-kofte | Mercimek köftesi | Linsen-Bulgur-Bällchen | koefte kofte köfte linsenköfte | linse_r 150, bulgur 150, olivenoel 45, zwiebel 110, mark 30, petersilie 40, salz 8 | 950 | Stück=32, 5 Stück=160 | 130-165
et-sote | Et sote | Rindfleischpfanne mit Paprika | etsote geschnetzeltes | rind_ro 500, tomate 360, zwiebel 110, paprika 150, mark 10, oel 35, salz 9 | 850 | klein=150, normal=230, groß=330 | 110-160
tas-kebap | Tas kebabı | Rindergulasch mit Kartoffeln | tas kebabi kebap gulasch | rind_g 600, kartoffel 350, zwiebel 150, olivenoel 50, mark 20, mehl 10, salz 13 | 1500 | klein=200, normal=300, groß=400 | 100-218
guvec | Güveç | Schmortopf mit Fleisch und Gemüse | guvec guevec | rind_g 500, zwiebel 200, kartoffel 350, aubergine 500, paprika 120, tomate 350, mark 20, oel 55, salz 15 | 1750 | klein=230, normal=350, groß=450 | 85-119
kavurma | Et kavurma | Gebratenes Fleisch im eigenen Fett | kavurma rind lamm | rind_g 1000, butter 40, bschmalz 20, salz 12 | 640 | klein=100, normal=150, groß=220 | 230-330
haslama | Et haşlama | Gekochtes Lamm mit Gemüse | haslama lamm suppe | lamm_f 700, kartoffel 300, karotte 200, zwiebel 100, butter 10, salz 14 | 1900 | klein=250, normal=350, groß=450 | 70-110
tandir | Kuzu tandır | Langsam gegartes Lamm | kuzu tandir lamm | lamm 1500, butter 25, salz 14 | 900 | klein=100, normal=150, groß=220 | 220-330
tavuk-sote | Tavuk sote | Hähnchenpfanne mit Paprika | hähnchen geschnetzeltes | hahn_b 700, paprika 200, tomate 250, zwiebel 150, oel 40, mark 16, salz 12 | 1250 | klein=150, normal=250, groß=350 | 95-125
tavuk-firin | Fırında tavuk patates | Hähnchenkeulen mit Kartoffeln vom Blech | firinda hähnchen ofen | hahn_s 1100, kartoffel 900, zwiebel 100, olivenoel 45, mark 32, salz 18 | 1950 | klein=250, normal=350, groß=500 | 140-170
beykoz | Hünkar beğendi | Gulasch auf Auberginenpüree | hunkar begendi hünkar | rind_g 500, aubergine 700, oel 27, butter 20, mehl 25, milch 400, kasar 90, mark 40, zwiebel 100, salz 14 | 1450 | klein=250, normal=350, groß=450 | 125-174
ali-nazik | Ali nazik | Hack auf Auberginenjoghurt | alinazik | aubergine 800, joghurt 300, knob 8, hack 400, butter 35, mark 15, paprika 60, salz 12 | 1250 | klein=200, normal=300, groß=400 | 100-160
ciger | Arnavut ciğeri | Gebratene Leberwürfel | arnavut cigeri leber | leber 500, mehl 50, oel 50, zwiebel 80, salz 7 | 520 | klein=100, normal=150, groß=220 | 180-260
menemen | Menemen | Rührei mit Tomate und Paprika | rührei ei eier | ei 220, tomate 400, paprika 100, oel 15, butter 12, salz 5 | 600 | klein=200, normal=300, groß=400 | 82-115
sucuk-ei | Sucuklu yumurta, selbst gemacht | Spiegeleier mit Sucuk | ei eier | ei 220, sucuk 90, butter 10, salz 1 | 275 | normal=150, groß=220 | 206-276
pilav | Pirinç pilavı | Butterreis mit Nudeln | pirinc pilavi pilav sehriyeli şehriyeli reis | reis 420, nudeln 80, butter 40, oel 15, salz 13 | 1250 | klein=120, normal=180, groß=280 | 160-190
nohutlu-pilav | Nohutlu pilav | Reis mit Kichererbsen | pilav reis | reis 450, kicher_g 200, butter 40, oel 15, salz 14 | 1450 | klein=120, normal=200, groß=300 | 155-175
bulgur-pilav | Bulgur pilavı | Bulgur mit Tomate und Paprika | bulgur pilavi pilav | bulgur 400, zwiebel 80, paprika 80, tomate 150, mark 16, butter 30, oel 15, salz 13 | 1300 | klein=120, normal=200, groß=300 | 114-145
ic-pilav | İç pilav | Reis mit Rosinen, Nüssen und Leber | ic pilav | reis 450, leber 150, zwiebel 100, rosine 40, walnuss 40, butter 60, salz 14 | 1500 | klein=120, normal=180, groß=280 | 170-215
makarna-k | Kıymalı makarna | Nudeln mit Hacksoße | kiymali nudeln hackfleisch | nudeln 250, hack 150, butter 15, zwiebel 110, mark 10, tomate 100, paprika 40, salz 8 | 850 | klein=220, normal=330, groß=450 | 150-180
makarna-y | Yoğurtlu makarna | Nudeln mit Knoblauchjoghurt | yogurtlu nudeln | nudeln 250, joghurt 300, butter 15, olivenoel 12, mark 20, knob 5, salz 7 | 900 | klein=220, normal=330, groß=450 | 135-160
makarna-f | Fırın makarna | Nudelauflauf mit Käse | firin makarna nudelauflauf | nudeln 400, milch 600, mehl 40, butter 60, ei 100, feta 150, kasar 100, salz 12 | 1750 | klein=180, normal=270, groß=400 | 160-210
manti | Mantı | Teigtaschen mit Hack und Joghurt | manti yogurtlu | mehl 400, ei 50, hack 250, zwiebel 100, joghurt 600, butter 50, mark 16, knob 8, salz 18 | 2000 | klein=200, normal=300, groß=420 | 140-165
eriste | Erişte | Hausgemachte Nudeln mit Käse | eriste nudeln | nudeln 400, butter 40, feta 100, walnuss 40, salz 9 | 1150 | klein=150, normal=230, groß=330 | 170-230
sigara | Sigara böreği | Frittierte Käseröllchen | sigara boregi börek boerek peynirli | yufka 450, feta 250, petersilie 20, ei 50, oel 130 | 880 | Stück=30, 4 Stück=120 | 311-395
tepsi-kase | Tepsi böreği mit Käse | Blechbörek | tepsi boregi börek boerek peynirli kol böregi | yufka 750, feta 250, ei 100, milch 150, oel 80, petersilie 20, salz 3 | 1320 | klein=80, normal=130, groß=200 | 242-304
tepsi-hack | Tepsi böreği mit Hackfleisch | Blechbörek | tepsi boregi börek boerek kiymali kıymalı kol böregi | yufka 750, hack 300, zwiebel 200, ei 100, milch 150, oel 85, salz 8 | 1360 | klein=80, normal=130, groß=200 | 255-305
tepsi-spinat | Tepsi böreği mit Spinat | Blechbörek | tepsi boregi börek boerek ispanakli ıspanaklı | yufka 750, spinat 500, feta 150, zwiebel 100, ei 100, milch 150, oel 80, salz 7 | 1550 | klein=80, normal=130, groß=200 | 198-256
tepsi-kart | Patatesli börek | Blechbörek mit Kartoffeln | tepsi boregi börek boerek | yufka 750, kartoffel_g 500, zwiebel 100, ei 100, milch 150, oel 85, salz 9 | 1580 | klein=80, normal=130, groß=200 | 200-245
su-borek-h | Su böreği, selbst gemacht | Schichtbörek mit Käse | su boregi börek boerek | mehl 500, ei 250, butter 110, feta 300, petersilie 40, milch 100, salz 8 | 1650 | klein=100, normal=150, groß=200 | 229-275
pogaca-h | Poğaça, selbst gemacht | Weiches Käsegebäck | pogaca poaca peynirli | mehl 500, joghurt 150, oel 95, butter 45, ei 50, feta 150, milch 60, salz 6 | 1000 | Stück=70 | 340-405
acma-h | Açma, selbst gemacht | Weicher Hefekringel | acma | mehl 550, milch 200, butter 120, zucker 30, ei 50, salz 8 | 1000 | Stück=90 | 314-414
katmer | Katmer | Blätterfladen mit Pistazien | katmer antep | mehl 250, butter 70, kaymak 90, pistazie 100, zucker 60, salz 2 | 700 | Stück=70, ganzer=200 | 340-400
pisi | Pişi | Frittiertes Hefebrot | pisi hefefladen | mehl 600, oel 90, salz 9, zucker 8 | 1100 | Stück=57, 3 Stück=170 | 244-385
cacik | Cacık | Joghurt mit Gurke | cacik tsatsiki tzatziki | joghurt 600, gurke 250, knob 8, olivenoel 12, salz 6 | 1000 | klein=100, normal=200 | 41-60
haydari | Haydari | Dicker Joghurt-Dip | meze | joghurt10 200, feta 90, olivenoel 22, knob 4, salz 1 | 320 | Esslöffel=30, Portion=60 | 180-220
coban | Çoban salatası | Hirtensalat | coban salatasi salat | tomate 250, gurke 350, paprika 90, zwiebel 100, olivenoel 34, zitrone 20, petersilie 15, salz 5 | 840 | klein=100, normal=180, groß=280 | 50-66
mevsim | Mevsim salata | Gemischter Salat mit Öl und Zitrone | mevsim salatasi salat | salat 200, tomate 150, gurke 150, karotte 80, olivenoel 25, zitrone 25, salz 4 | 630 | klein=80, normal=150, groß=250 | 40-65
ezme | Acılı ezme | Scharfer Tomaten-Paprika-Dip | acili ezme meze | tomate 300, paprika_r 150, zwiebel 60, mark 25, olivenoel 25, granat 15, petersilie 20, salz 6 | 560 | Esslöffel=25, Portion=60 | 60-110
patlican-salata | Patlıcan salatası | Auberginensalat | patlican salatasi közlenmis meze | aubergine 800, olivenoel 40, knob 8, zitrone 20, paprika_r 100, salz 7 | 750 | klein=60, normal=120 | 60-110
humus | Humus | Kichererbsenmus | hummus meze | kicher_g 400, tahin 80, olivenoel 35, zitrone 40, knob 6, salz 7 | 640 | Esslöffel=30, Portion=80 | 180-270
irmik-helva | İrmik helvası | Grießhelva | irmik helvasi | griess 250, butter 110, zucker 200, milch 500, walnuss 40 | 1000 | klein=60, normal=100, groß=160 | 230-320
un-helva | Un helvası | Mehlhelva | un helvasi | mehl 250, butter 110, oel 20, zucker 200 | 780 | Stück=25, normal=75 | 330-420
sutlac-h | Fırın sütlaç, selbst gemacht | Milchreis aus dem Ofen | sütlac suetlac firin | milch 1000, reis 100, zucker 150, staerke 25 | 1200 | normal=200 | 110-145
kek | Kek | Einfacher Rührkuchen | kuchen sade | mehl 300, ei 165, zucker 200, oel 90, milch 150 | 830 | Stück=60 | 310-380
"""
