"""Türkisches Essen unterwegs: Imbiss, Restaurant, Bäckerei, Süßes, Getränke.
Gerechnet aus üblichen Zutaten (Quellen: Speisekarten mit Gewicht und kcal, Etiketten, Rezepte, Stand Dezember 2026).
Zeile: Kennung | Name | Deutsch | Suchwörter | Zutaten in g (eine Portion) | Gewicht fertig (leer = Summe) | Portionen | veröffentlichte kcal je 100 g von-bis
Die Kennung bleibt für immer gleich: Sie steht in gespeicherten Favoriten."""
AUS = """
doner-rind | Döner im Brot, Kalb/Rind | Dönertasche | doener döner kebap kebab ekmek arasi dana fladenbrot | fladen 120, doner_r 120, salat 110, joghurt 37, mayo 13 | | klein=300, normal=400, groß=550 | 165-215
doner-hahn | Döner im Brot, Hähnchen | Dönertasche | hähnchendöner doener döner kebap kebab tavuk ekmek arasi chicken fladenbrot | fladen 120, doner_h 120, salat 110, joghurt 37, mayo 13 | | klein=300, normal=400, groß=550 | 160-215
durum-rind | Dürüm Döner, Kalb/Rind | Yufka, gerollt | dürum dueruem doener döner kebap kebab wrap yufka rolle | lavas 110, doner_r 140, salat 110, joghurt 42, mayo 18 | | klein=320, normal=420, groß=550 | 175-235
durum-hahn | Dürüm Döner, Hähnchen | Yufka, gerollt | hähnchendöner hähnchendürüm dürum dueruem doener döner tavuk kebap kebab wrap yufka chicken rolle | lavas 110, doner_h 140, salat 110, joghurt 42, mayo 18 | | klein=320, normal=420, groß=550 | 165-225
doner-box | Döner Box mit Pommes | | doener döner dönerbox kebap kebab | pommes 170, doner_r 140, salat 60, joghurt 38, mayo 22 | | klein=330, normal=430, groß=560 | 205-280
teller-reis | Dönerteller mit Reis | mit Salat und Soße | doener döner kebap kebab pilav teller | doner_r 180, reis_g 172, butter 6, salat 130, joghurt 42, mayo 18, salz 1.5 | | klein=400, normal=550, groß=680 | 150-185
teller-pommes | Dönerteller mit Pommes | mit Salat und Soße | doener döner kebap kebab teller | doner_r 180, pommes 180, salat 130, joghurt 42, mayo 18 | | klein=400, normal=550, groß=680 | 170-235
teller-salat | Dönerteller mit Salat | ohne Beilage | doener döner kebap kebab teller low carb | doner_r 200, salat 195, joghurt 45, mayo 15 | | normal=455 | 110-145
doner-fleisch-r | Dönerfleisch, Kalb/Rind | pur | doener döner kebap | doner_r 100 | | Portion=130 | 220-324
doner-fleisch-h | Dönerfleisch, Hähnchen | pur | hähnchendöner doener döner tavuk kebap | doner_h 100 | | Portion=130 | 200-258
falafel-brot | Falafel im Brot | | falafeltasche fladenbrot vegetarisch | fladen 120, falafel 120, salat 110, joghurt 37, mayo 13 | | klein=300, normal=400, groß=500 | 170-235
falafel-durum | Falafel-Dürüm | | falafel wrap yufka vegetarisch rolle | lavas 110, falafel 120, salat 110, joghurt 42, mayo 18 | | normal=400, groß=500 | 180-235
lahmacun | Lahmacun | dünner Fladen mit Hack | lahmacum türkische pizza lahmadschun | mehl 58, hack 45, tomate 20, zwiebel 14, paprika 8, petersilie 4, oel 3, mark 3, salz 1.2 | 150 | klein=120, normal=150, groß=190 | 165-275
lahmacun-salat | Lahmacun mit Salat und Soße | gerollt | lahmacum türkische pizza rolle | mehl 66, hack 51, tomate 23, zwiebel 16, paprika 9, mark 3, oel 3, salz 1.5, salat 130, joghurt 34, mayo 26 | 360 | normal=370, groß=450 | 135-215
lahmacun-doner | Lahmacun mit Dönerfleisch | mit Salat und Soße, gerollt | lahmacum türkische pizza rolle doener | mehl 66, hack 51, tomate 23, zwiebel 16, paprika 9, mark 3, oel 3, salz 1.5, doner_r 100, salat 130, joghurt 39, mayo 21 | 460 | normal=460, groß=550 | 125-245
pide-hack | Pide mit Hackfleisch | kıymalı pide | kiymali schiffchen | mehl 138, hack 100, tomate 30, zwiebel 30, oel 5, butter 8, salz 2.8 | 350 | klein=270, normal=350, groß=420 | 215-300
pide-kase | Pide mit Käse | kaşarlı pide | kasarli peynirli schiffchen | mehl 138, kasar 110, butter 8, oel 3, salz 2 | 330 | klein=240, normal=330, groß=400 | 205-350
pide-sucuk | Pide mit Sucuk und Käse | sucuklu kaşarlı pide | sucuklu kasarli schiffchen knoblauchwurst | mehl 138, sucuk 60, kasar 80, butter 5, salz 2 | 340 | klein=250, normal=340, groß=400 | 225-315
pide-kusbasi | Pide mit Fleischwürfeln | kuşbaşılı pide | kusbasili schiffchen | mehl 138, rind_ro 110, tomate 30, paprika 30, oel 5, butter 5, salz 2.8 | 340 | klein=250, normal=340, groß=420 | 200-270
pide-spinat | Pide mit Spinat und Käse | ıspanaklı pide | ispanakli schiffchen | mehl 138, spinat 100, feta 60, zwiebel 20, oel 6, butter 5, salz 2 | 350 | klein=250, normal=350, groß=420 | 180-260
pide-mix | Pide gemischt | karışık pide | karisik schiffchen | mehl 138, hack 40, rind_ro 40, sucuk 25, kasar 50, tomate 30, butter 5, salz 2.5 | 370 | klein=270, normal=370, groß=440 | 215-290
kofte-brot | Köfte im Brot | köfte ekmek | koefte ekmek arasi frikadelle | weissbrot 130, kofte 110, salat 70, oel 3 | | normal=310, groß=400 | 200-270
kofte-aus | Köfte vom Grill | ızgara köfte | izgara koefte frikadelle hackfleisch inegöl | kofte 100 | | Stück=28, Portion=170 | 174-296
tantuni | Tantuni Dürüm | | rind wrap mersin | lavas 80, rind_ke 100, oel 12, salat 70, salz 1 | | normal=260, groß=340 | 190-270
kokorec | Kokoreç im Brot | | kokorec innereien | weissbrot 120, kokorec 110, tomate 30, salz .5 | | klein=135, normal=260 | 180-290
balik-ekmek | Balık ekmek | Fischbrötchen mit Makrele | balik ekmek fisch | weissbrot 130, makrele 100, salat 60, oel 8, salz .8 | | normal=300 | 205-255
kumpir | Kumpir | gefüllte Ofenkartoffel | ofenkartoffel | kartoffel_b 400, butter 25, kasar 50, mais 40, erbsen 30, wurst 40, oliven 20, salat 50, mayo 15, ketchup 20 | | klein=450, normal=700, groß=900 | 110-170
islak-burger | Islak hamburger | Burger in Tomatensoße | islak burger nasser | weissbrot 58, kofte 45, passata 27, butter 4, salz .4 | | Stück=135 | 185-265
midye | Midye dolma | gefüllte Muschel | muscheln | reis_g 10.6, muschel 5, oel 1, salz .12 | | Stück=17, 10 Stück=170 | 125-190
cigkofte-durum | Çiğ köfte Dürüm | vegan, scharf | cig köfte cigköfte tschig koefte wrap | lavas 70, cigkofte 110, salat 50, granat 20 | | klein=200, normal=250, groß=400 | 165-230
cigkofte | Çiğ köfte | vegan, scharf | cig köfte cigköfte tschig koefte bulgur | cigkofte 100 | | Stück=20, Portion=125 | 140-230
gozleme-kase | Gözleme mit Käse | gefüllter Teigfladen | gözleme goezleme peynirli | mehl 90, feta 60, petersilie 10, butter 10, salz .8 | 220 | normal=230 | 190-260
gozleme-spinat | Gözleme mit Spinat | gefüllter Teigfladen | gözleme goezleme ispanakli ıspanaklı | mehl 90, spinat 70, feta 40, zwiebel 15, butter 10, salz 1 | 240 | normal=240 | 160-245
gozleme-hack | Gözleme mit Hackfleisch | gefüllter Teigfladen | gözleme goezleme kiymali kıymalı | mehl 90, hack 60, zwiebel 30, butter 10, salz 1.5 | 225 | normal=230 | 180-265
gozleme-kart | Gözleme mit Kartoffeln | gefüllter Teigfladen | gözleme goezleme patatesli | mehl 90, kartoffel_g 80, zwiebel 15, oel 4, butter 10, salz 1.5 | 230 | normal=230 | 180-250
tost-mix | Tost mit Käse und Sucuk | karışık tost | karisik tost ayvalik toast | weissbrot 120, kasar 50, sucuk 50, butter 8 | | normal=230, groß=320 | 280-370
tost-kase | Tost mit Käse | kaşarlı tost | kasarli tost toast | weissbrot 110, kasar 65, butter 8 | | normal=185 | 290-400
iskender | İskender kebap | Döner mit Brot, Joghurt, Tomatensoße | iskender doener döner bursa | doner_r 150, fladen 120, passata 100, joghurt 120, butter 25, paprika 40, salz 1.5 | | klein=400, normal=550, groß=680 | 145-220
adana | Adana kebap, Teller | Hackspieß mit Pilav und Brot | adana kebab scharf spieß | adana 180, reis_g 143, butter 9, fladen 60, salat 150, salz 1 | | klein=400, normal=540, groß=700 | 160-210
adana-pur | Adana kebap, nur Fleisch | Hackspieß | adana urfa kebab spieß | adana 100 | | Spieß=120, Portion=180 | 220-260
adana-durum | Adana Dürüm | Hackspieß im Fladen | adana urfa kebab wrap | lavas 100, adana 120, salat 100 | | normal=320, groß=440 | 170-230
urfa | Urfa kebap, Teller | Hackspieß, mild | urfa kebab spieß | adana 180, reis_g 143, butter 9, fladen 60, salat 150, salz 1 | | klein=400, normal=540, groß=700 | 160-210
sis-lamm | Şiş kebap vom Lamm, Teller | Fleischspieß mit Pilav | sis schisch kebab kuzu spieß | lamm_s 180, reis_g 143, butter 7, fladen 40, salat 130, salz 2 | | normal=500, groß=650 | 145-195
sis-hahn | Tavuk şiş, Teller | Hähnchenspieß mit Pilav | tavuk sis schisch kebab hähnchen spieß | hahn_m 180, reis_g 143, butter 7, fladen 40, salat 130, oel 5, salz 1.5 | | normal=500, groß=650 | 130-175
sis-hahn-pur | Tavuk şiş, nur Fleisch | Hähnchenspieß | tavuk sis schisch kebab hähnchen spieß | hahn_m 190, oel 5, salz 1.5 | | Portion=190 | 150-250
beyti | Beyti sarma | Hackspieß im Fladen mit Joghurt | beyti kebab | adana 150, lavas 70, kasar 20, joghurt 100, passata 50, butter 15, reis_g 97, salz 1 | | normal=500, groß=650 | 165-235
grillteller | Gemischter Grillteller | karışık ızgara | karisik izgara mixed grill | adana 90, lamm_s 90, hahn_m 90, kofte 60, reis_g 143, butter 9, fladen 50, salat 130, salz 2 | | klein=450, normal=650, groß=800 | 155-240
pilav-doner | Pilav üstü döner | Döner auf Butterreis | pilav üstü doener reis | doner_r 120, reis_g 238, butter 13, tomate 50, salz 1.8 | | normal=425 | 135-190
hochzeit | Hochzeitsessen, Hauptteller | Fleisch, Pilav, Gemüse | dügün yemegi düğün hochzeit | rind_ke 130, reis_g 190, butter 16, karotte 40, erbsen 40, oel 5, salz 3 | | normal=420, groß=550 | 145-190
mercimek-aus | Mercimek çorbası, Restaurant | Linsensuppe | corbasi suppe corba | linse_r 35, zwiebel 15, karotte 10, mehl 4, butter 5, oel 3, mark 2, salz 2.5 | 300 | klein=200, normal=300 | 60-95
pilav-aus | Pilav, Beilage | Butterreis | reis beilage pirinc | reis 55, butter 6, salz 1.2 | 150 | normal=150, groß=250 | 155-200
simit | Simit | Sesamring | sesamkringel | mehl 72, sesam 12, pekmez 4, oel 2, salz 1.1 | 108 | klein=85, normal=110, groß=125 | 280-360
acma | Açma | weicher Hefering | acma | mehl 50, margarine 8, oel 6, zucker 4, milch 15, salz .7 | 88 | Stück=90 | 340-420
pogaca-kase | Poğaça mit Käse | gefülltes Hefegebäck | pogaca poaca peynirli | mehl 36, oel 7, butter 6, feta 12, joghurt 8, ei 3, salz .5 | 72 | klein=45, normal=75, groß=100 | 324-420
pogaca-pur | Poğaça ohne Füllung | Hefegebäck | pogaca poaca sade | mehl 39, oel 7, butter 7, joghurt 8, milch 6, ei 3, salz .6 | 70 | klein=45, normal=70, groß=95 | 340-450
su-borek | Su böreği | Schichtbörek mit Käse | su boregi börek boerek | mehl 78, ei 22, feta 45, butter 14, oel 5, salz 1.2 | 200 | normal=200 | 175-300
kol-borek-k | Kol böreği mit Käse | Bäckerei | kol boregi börek boerek peynirli | yufka 85, feta 37, oel 9, butter 4, milch 12 | 148 | normal=150, groß=220 | 270-345
kol-borek-h | Kol böreği mit Hackfleisch | Bäckerei | kol boregi börek boerek kiymali kıymalı | yufka 85, hack 45, zwiebel 15, oel 9, butter 4, milch 12, salz .8 | 150 | normal=150, groß=220 | 270-380
bazlama | Bazlama | dickes Pfannenbrot | brot ekmek | bazlama 100 | | Stück=150 | 225-245
lavas | Lavaş | dünnes Fladenbrot | lavas dürüm yufka wrap brot | lavas 100 | | klein=65, groß=100 | 285-315
sucuk | Sucuk | Knoblauchwurst | sucuk wurst | sucuk 100 | | Scheibe=7, Portion=45 | 370-420
pastirma | Pastırma | luftgetrocknetes Rindfleisch | pastirma schinken | pastirma 100 | | Scheibe=8, Portion=30 | 135-150
beyaz-peynir | Beyaz peynir | Weißkäse | schafskäse feta salzlakenkäse | bpeynir 100 | | Scheibe=30, Portion=60 | 206-280
kasar | Kaşar | Schnittkäse | kasar peyniri käse | kasar 100 | | Scheibe=25 | 320-345
hellim | Hellim | Halloumi, Grillkäse | halloumi grillkäse käse | hellim 100 | | Scheibe=30, Portion=80 | 320-378
tulum | Tulum peyniri | gereifter Krümelkäse | käse | tulum 100 | | Portion=30 | 321-353
kaymak | Kaymak | dicker Rahm | rahm sahne | kaymak 100 | | Portion=30 | 560-575
bal-kaymak | Bal kaymak | Honig mit Rahm | honig | honig 50, kaymak 30 | | klein=50, normal=80 | 380-430
tahin-pekmez | Tahin-Pekmez | Sesammus mit Traubensirup | tahin pekmez | tahin 45, pekmez 55 | | Esslöffel=20, Schälchen=40 | 400-500
helva | Tahin helvası | Sesamhalva | helva halva | helva 100 | | Stück=40 | 540-600
sucuklu-yumurta | Sucuklu yumurta | Spiegeleier mit Sucuk | ei eier | ei 110, sucuk 40, butter 8 | 150 | normal=155 | 230-290
menemen-aus | Menemen, Restaurant | Rührei mit Tomate und Paprika | rührei ei eier | ei 110, tomate 110, paprika 50, oel 6, butter 5, salz 1.8 | 265 | normal=270 | 90-140
serpme | Serpme kahvaltı, pro Person | Frühstückstafel | kahvalti frühstück türkisches frühstück | bpeynir 40, kasar 30, oliven 25, honig 25, kaymak 25, butter 8, konf 20, ei 40, tomate 90, sucuk 30, gurke 55, weissbrot 110, yufka 25, oel 5 | | klein=380, normal=530, groß=650 | 145-260
baklava-p | Baklava mit Pistazie | | baklava fistikli fıstıklı pistazien | pistazie 5, butter 6, sirup 14, mehl 10.5, milch 4 | 38 | Stück=40, 3 Stück=120 | 400-550
baklava-w | Baklava mit Walnuss | | baklava cevizli walnüsse | walnuss 6, butter 5, sirup 16, mehl 11 | 39 | Stück=40, 3 Stück=120 | 400-550
kunefe | Künefe | Fadenteig mit Käse und Sirup | künefe kuenefe | kadayif 60, kkaese 60, butter 22, sirup 55, pistazie 3 | 195 | klein=130, normal=200 | 280-400
kadayif | Kadayıf | Fadenteig mit Nüssen und Sirup | kadayif | kadayif 50, walnuss 18, butter 13, sirup 67 | 148 | normal=150 | 244-385
sekerpare | Şekerpare | Grießkeks in Sirup | sekerpare | mehl 13, griess 4, butter 5.5, ei 3, zucker 3, sirup 15 | 43 | Stück=43, 3 Stück=130 | 290-390
revani | Revani | Grießkuchen in Sirup | revani | griess 20, mehl 10, zucker 6, ei 12, joghurt 10, oel 6, sirup 45 | 108 | Stück=110 | 260-310
tulumba | Tulumba | frittiertes Spritzgebäck in Sirup | tulumba | mehl 9, ei 3, oel 3, sirup 15 | 30 | Stück=30, 3 Stück=90 | 280-370
lokma | Lokma | frittierte Teigkugel in Sirup | lokma | mehl 7.5, oel 2.5, sirup 10 | 21 | Stück=21, 5 Stück=105 | 330-400
sutlac | Sütlaç | Milchreis | sütlac suetlac | milch 160, reis 14, zucker 20, staerke 4 | 195 | normal=200 | 111-140
kazandibi | Kazandibi | karamellisierter Milchpudding | pudding | milch 150, zucker 24, staerke 13, butter 2 | 180 | normal=180 | 130-160
muhallebi | Muhallebi | Milchpudding | pudding | milch 158, zucker 17, staerke 13 | 180 | normal=180 | 105-145
asure | Aşure | Süßspeise mit Weizen und Früchten | asure noahspeise | weizen 25, kicher_g 15, bohne_g 15, zucker 33, rosine 10, aprikose 10, walnuss 10 | 250 | normal=250 | 97-165
trilece | Trileçe | Milchkuchen mit Karamell | trilece tres leches kuchen | biskuit 50, milch 50, sahne 28, zucker 14 | 140 | normal=140, groß=190 | 205-290
lokum | Lokum | türkischer Honig | lokum turkish delight | lokum 100 | | Stück=12, 3 Stück=36 | 330-375
dondurma | Dondurma | Maraş-Eis | dondurma eis maras | dondurma 100 | | Kugel=55 | 159-195
turk-kahve | Türkischer Kaffee, gesüßt | orta şekerli | türk kahvesi kahve mokka kaffee | wasser 57, zucker 4, kaffee_p 1 | 60 | Tasse=60 | 20-50 | ml
ayran | Ayran | | airan joghurtgetränk | ayran 100 | | klein=200, normal=250, groß=300 | 30-40 | ml
salgam | Şalgam | | salgam suyu rübensaft | salgam 100 | | normal=300 | 2-20 | ml
boza | Boza | | hirsegetränk | boza 100 | | Glas=200 | 85-100 | ml
sahlep | Sahlep | heißes Milchgetränk | salep | milch 185, zucker 12, staerke 4 | 200 | Glas=200 | 75-100 | ml
gazoz | Gazoz | türkische Limonade | uludag limo limonade | gazoz 100 | | Glas=250, Dose=330 | 34-40 | ml
sosse-joghurt | Joghurtsoße | Dönersoße | sosse soße yogurt knoblauch cacik | joghurt 45, mayo 5, salz .4 | | Portion=50 | 70-155
sosse-kraeuter | Kräutersoße | Dönersoße | sosse soße | joghurt 38, mayo 12, salz .4 | | Portion=50 | 80-225
sosse-knob | Knoblauchsoße | Dönersoße | sosse soße | joghurt 35, mayo 15, salz .4 | | Portion=50 | 150-300
sosse-scharf | Scharfe Soße | Dönersoße | sosse soße aci | passata 34, mark 4, oel 2, salz .5 | | Portion=40 | 40-120
"""
