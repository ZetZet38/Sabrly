"""Alltagsliste: Lebensmittel mit einfachem Namen, Zuständen (roh/gekocht …) und üblichen Stückgrößen.
Nährwerte kommen immer aus dem Bundeslebensmittelschlüssel (BLS 4.0) über den Code.
Zeile: Name | andere Suchwörter | Zustände „Bezeichnung=Code“, getrennt durch Komma | Stücke „Bezeichnung=Gramm“, getrennt durch Komma
Ein Zustand ohne Bezeichnung („=Code“) heißt: es gibt nur einen. Steht am Ende „| ml“, wird in Millilitern gemessen."""
LISTE = """
Reis | weißer reis basmati jasmin pirinc | roh=C352000, gekocht=C352032 | Tasse gekocht=160
Reis, Vollkorn | naturreis | roh=C351000, gekocht=C351032 |
Reis, Parboiled | langkornreis | roh=C359000, gekocht=C359032 |
Nudeln | pasta spaghetti makkaroni makarna penne | roh=E401000, gekocht=E401032 |
Nudeln, Vollkorn | pasta spaghetti | gekocht=E530032 |
Eiernudeln | spätzle pasta | gekocht=E432032 |
Bulgur | weizengrütze | roh=C119100, gekocht=C119132 |
Couscous | | roh=C119200, gekocht=C119232 |
Quinoa | | roh=C118000, gekocht=C118032 |
Kartoffeln | patates erdäpfel | roh=K110100, gekocht=K110132, mit Schale gekocht=K120134, gebacken=K110162 | klein=70, mittel=110, groß=170
Bratkartoffeln | | =X651043 | Portion=200
Kartoffelpüree | kartoffelbrei stampf | =X634012 | Portion=200
Pommes frites | fritten | frittiert=X654042, Backofen=K130262 | klein=100, normal=150, groß=220
Süßkartoffel | batate | roh=K420100, gekocht=K420132, gebacken=K420162 | mittel=200
Haferflocken | oats porridge yulaf | trocken=C133000, gekocht=C133032 | Esslöffel=10
Müsli | | mit Früchten=C512300, Schokolade=C513300, ohne Früchte=C512000 | Portion=50
Cornflakes | | =C515000 | Portion=30
Porridge | haferbrei | mit Milch=X9A2060 | Schale=250
Mehl | weizenmehl un | Type 405=C214100, Type 550=C214200, Type 1050=C213200 | Esslöffel=10
Grieß | irmik weizengrieß | roh=C218000 |
Speisestärke | maisstärke nisasta | =C446000 | Esslöffel=10
Weizenbrötchen | brötchen semmel schrippe | =B511000 | Stück=50
Vollkornbrötchen | | =B401000 | Stück=65
Laugenbrezel | brezel breze laugengebäck | =B723000 | Stück=80
Toastbrot | toast buttertoast | =B314000 | Scheibe=25
Vollkorntoast | toast | =B111200 | Scheibe=25
Vollkornbrot | | =B101000 | Scheibe=50
Mischbrot | graubrot roggenmischbrot | =B271000 | Scheibe=45
Roggenbrot | | =B221000 | Scheibe=45
Weißbrot | baguette ekmek ciabatta weizenbrot | =B311000 | Scheibe=30
Dinkelbrot | | =B710500 | Scheibe=45
Eiweißbrot | proteinbrot | =B881100 | Scheibe=45
Fladenbrot | pide ekmeği ekmek ramazan pidesi weizenfladen | =B782100 | Stück=50, Viertel=125, Halbes=250
Knäckebrot | | =B6A2100 | Scheibe=10
Croissant | | =D771600 | Stück=60
Reiswaffeln | | =C532800 | Stück=8
Ei | eier hühnerei yumurta | gekocht=E111132, roh=E111100, Spiegelei=Y710142, Rührei=Y720143 | Größe M=52, Größe L=60
Eiklar | eiweiß | roh=E113100, gekocht=E113132 | vom Ei M=33
Eigelb | dotter | roh=E112100 | vom Ei M=18
Milch, 3,5 % | vollmilch süt | =M111300 | Glas=200, Schuss=30 | ml
Milch, 1,5 % | fettarme milch süt | =M111200 | Glas=200, Schuss=30 | ml
Milch, 0,1 % | magermilch | =M111100 | Glas=200, Schuss=30 | ml
Haferdrink | hafermilch oatly | =C660000 | Glas=200, Schuss=30 | ml
Mandeldrink | mandelmilch | =H800000 | Glas=200, Schuss=30 | ml
Sojadrink | sojamilch | =H841100 | Glas=200, Schuss=30 | ml
Buttermilch | | =M150000 | Glas=200 | ml
Kefir | | =M130300 | Glas=200 | ml
Joghurt, 3,5 % | naturjoghurt yogurt yoğurt | =M141300 | Becher=150, Esslöffel=20
Joghurt, 1,5 % | naturjoghurt fettarm yogurt | =M141200 | Becher=150, Esslöffel=20
Joghurt, 10 % | griechischer joghurt sahnejoghurt süzme yoğurt | =M141500 | Becher=150, Esslöffel=20
Skyr | | =M710100 | Becher=150, Esslöffel=25
Quark | magerquark topfen speisequark | mager=M713100, Halbfett 20 %=M713300, 40 %=M713500 | Esslöffel=30, Packung=250
Körniger Frischkäse | hüttenkäse cottage cheese lor | leicht=M711100, normal=M711300 | Becher=200
Frischkäse | philadelphia streichkäse | normal=M710700, Doppelrahm=M710800 | Portion=25
Butter | tereyağı | =Q630000 | Teelöffel=5, Portion=10
Butterschmalz | ghee sade yağ | =Q683000 | Esslöffel=12
Margarine | | normal=Q400000, halbfett=Q440000 | Teelöffel=5, Portion=10
Schlagsahne | sahne krema rahm | 30 %=M173800, 36 %=M173900 | Esslöffel=12
Schmand | saure sahne | =M172700 | Esslöffel=20
Gouda | käse schnittkäse | 48 %=M402600, 40 %=M402500, 30 %=M402400 | Scheibe=30
Butterkäse | käse | =M501700 | Scheibe=30
Emmentaler | käse | =M304600 | Scheibe=30
Mozzarella | käse | normal=M032100, light=M0A1000 | Kugel=125
Feta | schafskäse hirtenkäse beyaz peynir weißkäse | =M012200 | Würfel=30, Packung=200
Halloumi | hellim grillkäse | roh=M524500, gegrillt=M524572 | Scheibe=30
Parmesan | hartkäse | =M306400 | Esslöffel=7
Camembert | weichkäse | =M602600 | Stück=30
Hähnchenbrust | hähnchenbrustfilet huhn tavuk göğsü chicken | roh=V416100, gebraten=V416182, Ofen=V416162, gegrillt=V416172, gekocht=V416132 | Filet roh=180
Hähnchenkeule | hähnchenschenkel oberschenkel tavuk but mit haut | roh=V4A5100, Ofen=V4A5162, geschmort=V4A5142 | Stück ohne Knochen=110
Hähnchenflügel | chicken wings kanat mit haut | roh=V417100, Ofen=V417162, gegrillt=V417172 | Stück ohne Knochen=30
Grillhähnchen | halbes hähnchen brathähnchen | =Y560312 | Halbes ohne Knochen=350
Putenbrust | truthahn hindi pute | roh=V486100, gebraten=V486182, gegrillt=V486172 | Schnitzel roh=150
Putenbrust-Aufschnitt | putenschinken aufschnitt geräuchert | =W561000 | Scheibe=15
Rinderhackfleisch | hackfleisch hack kıyma rind | roh=U010100, gebraten=U010182, gekocht=U010132 |
Kalbshackfleisch | hackfleisch hack kıyma kalb | roh=U030100 |
Rindersteak | steak hüfte rumpsteak biftek | roh=U131100, gebraten=U131182, gegrillt=U131172 | Stück roh=200
Rinderfilet | filet | roh=U211100, gebraten=U216182 | Stück roh=180
Rindergulasch-Fleisch | rindfleisch würfel dana kuşbaşı | roh=U151100, geschmort=U151142 |
Kalbsschnitzel | kalbfleisch | roh=U342100, gebraten=U342182 | Stück roh=130
Lammkotelett | pirzola lamm | roh=U727100, gebraten=U727182, gegrillt=U727172 | Stück ohne Knochen=45
Lammfleisch, mager | lamm kuzu nuss keule | roh=U817100, Ofen=U817162 |
Lammschulter | lamm kuzu | roh=U867100 |
Rinderleber | leber ciğer | roh=V531100, gebraten=V531182 | Portion=125
Rindersalami | salami wurst sucuk ähnlich | =W145000 | Scheibe=7
Geflügelsalami | salami wurst | =W147000 | Scheibe=7
Geflügelwürstchen | wiener würstchen sosis | =W212000 | Stück=50
Geflügelmortadella | aufschnitt wurst | =W288100 | Scheibe=15
Frikadelle, Rind | bulette hackfleisch fleischküchle | =Y036610 | Stück=100
Putenschnitzel, paniert | schnitzel | =Y583312 | Stück=170
Lachs | salmon somon | roh=T410100, gebraten=T410062, gedünstet=T410052, geräuchert=T410600 | Filet roh=125
Thunfisch, Dose | ton balığı | eigener Saft=T121902, in Öl=T121702 | Dose abgetropft=140
Forelle | alabalık | roh=T422100, gegrillt=T420172, geräuchert=T422600 | Filet=125
Makrele | uskumru | roh=T107100, gegrillt=T107172, geräuchert=T107600 | Filet=120
Sardinen | sardalya hamsi | roh=T105100, gegrillt=T105172 |
Garnelen | shrimps karides krabben | roh=T753100, gekocht=T753132 |
Fischstäbchen | | gebraten=Y695112, Ofen=T930162 | Stück=30
Tofu | | roh=H861000, gebraten=H861082 | Block=200
Linsen, rot | mercimek kırmızı | roh=H730000, gekocht=H730032 |
Linsen | mercimek braun tellerlinsen yeşil | roh=H725100, gekocht=H730132 |
Kichererbsen | nohut | roh=G770400, gekocht=G770432, Dose=H720902 | Dose abgetropft=240
Kidneybohnen | barbunya | roh=H742100, gekocht=H742132, Dose=H742902 | Dose abgetropft=240
Weiße Bohnen | kuru fasulye | gekocht=H740132, in Tomatensoße=H900900 |
Grüne Bohnen | fasulye buschbohnen | roh=G710100, gekocht=G710132 |
Erbsen | bezelye | roh=G760100, gekocht=G760132, Dose=G760902 |
Mais, Dose | zuckermais mısır | Dose=G570902, gekocht=G570132 | Esslöffel=20
Hummus | humus kichererbsenmus | =H960000 | Esslöffel=25
Falafel | | =Y9A1050 | Stück=25
Apfel | elma | =F110100 | klein=120, mittel=160, groß=200
Banane | muz | =F503100 | klein=90, mittel=120, groß=150
Birne | armut | =F130100 | Stück=170
Orange | portakal apfelsine | =F603100 | Stück=150
Mandarine | clementine mandalina | =F606100 | Stück=70
Grapefruit | | =F604100 | Halbe=130
Zitrone | limon | =F601100 | Stück=60
Weintrauben | trauben üzüm | =F310100 | Handvoll=100
Erdbeeren | çilek beeren | =F301100 | Schale=250, Stück=12
Heidelbeeren | blaubeeren beeren | =F304100 | Handvoll=60, Schale=125
Himbeeren | beeren | =F302100 | Schale=125
Kirschen | kiraz | =F211100 | Handvoll=100
Pfirsich | şeftali | =F203100 | Stück=120
Nektarine | | =F202100 | Stück=120
Aprikose | kayısı | =F201100 | Stück=45
Pflaume | erik zwetschge | =F220100 | Stück=35
Kiwi | | =F514100 | Stück=70
Mango | | =F516100 | Stück=250
Ananas | | =F501100 | Scheibe=90
Wassermelone | karpuz melone | =F535100 | Spalte=300
Honigmelone | kavun melone | =F533100 | Spalte=150
Granatapfel | nar | =F506100 | Kerne eines Apfels=130
Avocado | | =F502100 | Halbe=75, Ganze=150
Feige | incir | frisch=F505100, getrocknet=F505400 | Stück frisch=50, Stück getrocknet=15
Dattel, getrocknet | hurma datteln | =F504400 | Stück=8, Medjool=20
Rosinen | kuru üzüm sultaninen | =F840100 | Esslöffel=12
Apfelmus | | ungesüßt=Y864112, gezuckert=F921900 | Schale=150
Tomate | domates | =G561100 | mittel=80, groß=130, Kirschtomate=15
Tomaten, passiert | dose passata | =R161200 | Packung=500
Tomatenmark | salça | =R160000 | Esslöffel=20
Gurke | salatalık salatgurke | =G520100 | Halbe=200, Ganze=400
Gewürzgurke | turşu saure gurke | =G520802 | Stück=40
Paprika | biber paprikaschote | rot=G543100, grün=G541100, gelb=G542100 | Stück=150
Karotte | möhre havuç mohrrübe | roh=G620100, gekocht=G620132 | Stück=80
Zwiebel | soğan | roh=G480100, gebraten=X548163 | Stück=80
Knoblauch | sarımsak | =G490100 | Zehe=3
Brokkoli | broccoli | roh=G312100, gekocht=G312132 | Portion=200
Blumenkohl | karnabahar | roh=G311100, gekocht=G311132 | Portion=200
Spinat | ıspanak | roh=G211100, gekocht=G210132 | Portion=150
Zucchini | kabak | roh=G582100, gebraten ohne Fett=G582182 | Stück=250
Aubergine | patlıcan | roh=G510100, gegrillt=G510172, in Öl gebraten=X551142 | Stück=300
Champignons | pilze mantar | =K701100 | Handvoll=80
Weißkohl | lahana kraut | roh=G342100, gekocht=G342132 |
Lauch | porree pırasa | roh=G470100, gekocht=G470132 | Stange=200
Okra | bamya | roh=G530100, gekocht=G530132 |
Kopfsalat | blattsalat marul | =G105100 | Portion=50
Eisbergsalat | blattsalat | =G103100 | Portion=50
Rucola | roka | =G130100 | Handvoll=20
Oliven | zeytin | schwarz=H520800, grün=H510802 | Stück=4
Olivenöl | zeytinyağı öl | =Q120000 | Teelöffel=4, Esslöffel=10
Rapsöl | öl | =Q180000 | Teelöffel=4, Esslöffel=10
Sonnenblumenöl | ayçiçek yağı öl | =Q320000 | Teelöffel=4, Esslöffel=10
Mandeln | badem nüsse | =H210100 | Handvoll=30
Walnüsse | ceviz nüsse | =H120100 | Handvoll=30, Hälfte=3
Haselnüsse | fındık nüsse | =H130100 | Handvoll=30
Cashewkerne | nüsse kaju | =H170100 | Handvoll=30
Pistazien | antep fıstığı nüsse | =H250600 | Handvoll ohne Schale=30
Erdnussmus | erdnussbutter peanut butter | =H110800 | Teelöffel=8, Esslöffel=18
Studentenfutter | nussmischung | =H810000 | Handvoll=30
Sonnenblumenkerne | çekirdek kerne | =H430100 | Esslöffel=10
Kürbiskerne | kerne | =H310100 | Esslöffel=10
Leinsamen | | =H410100 | Esslöffel=10
Sesam | susam | =H420100 | Esslöffel=10
Tahin | sesammus | =Q901000 | Esslöffel=18
Honig | bal | =S120000 | Teelöffel=8, Esslöffel=20
Marmelade | konfitüre reçel | =S132000 | Teelöffel=10, Portion=25
Nuss-Nougat-Creme | nutella schokocreme | =S145000 | Teelöffel=10, Portion=20
Zucker | şeker | =S111000 | Teelöffel=4, Würfel=3, Esslöffel=12
Traubensirup | pekmez dicksaft | =S157000 | Esslöffel=20
Ahornsirup | | =S151100 | Esslöffel=20
Vollmilchschokolade | schokolade çikolata | =S539900 | Riegel=20, Tafel=100
Zartbitterschokolade | schokolade bitterschokolade | =S560000 | Riegel=20, Tafel=100
Kekse | plätzchen butterkeks bisküvi | =D630400 | Stück=6
Fruchtgummi | gummibärchen haribo süßigkeiten | =S361000 | Handvoll=30
Kartoffelchips | chips cips | =K280100 | Handvoll=25, Packung=150
Salzstangen | salzbrezeln | =D064000 | Handvoll=25
Popcorn | | gesüßt=C519000, gesalzen=C518000 | Schale=30
Müsliriegel | riegel | =S830000 | Stück=25
Käsekuchen | kuchen cheesecake | =D4A3000 | Stück=120
Berliner | krapfen pfannkuchen donut | =D7A6200 | Stück=60
Pfannkuchen | eierkuchen crepe | =X929212 | Stück=90
Milchreis | sütlaç | =X810033 | Schale=250
Pizza Margherita | pizza | =X912033 | ganze=330
Pizza Thunfisch | pizza tonno | =X915233 | ganze=400
Hamburger | burger | =Y911060 | Stück=110
Cheeseburger | burger | =Y911160 | Stück=120
Lasagne | nudelauflauf | =X730033 | Portion=350
Nudeln Bolognese | spaghetti hackfleischsoße | =X740433 | Teller=400
Gulasch, Rind | | =Y1A1000 | Portion=300
Kartoffelsalat | | mit Mayonnaise=X1A2020, mit Brühe=X1A2010 | Portion=200
Gemischter Salat | | mit Essig und Öl=X201400, mit Joghurt=X201600, ohne Soße=X201160 | Portion=150
Sushi mit Lachs | | =Y627112 | Stück=30
Ketchup | | =R141100 | Esslöffel=15
Mayonnaise | mayo | normal=Q991000, Salatmayonnaise=Q993000 | Esslöffel=15
Senf | hardal | =R132000 | Teelöffel=5
Sojasoße | sojasauce | =R143000 | Esslöffel=10 | ml
Wasser | mineralwasser su | =N110000 | Glas=250 | ml
Kaffee | kahve | schwarz=N410100 | Tasse=150, Becher=250 | ml
Tee | çay schwarztee | ungesüßt=N630000 | Glas=150 | ml
Cola | limonade softdrink | normal=N330000, zero=N331000 | Glas=200, Dose=330, Flasche=500 | ml
Orangenlimonade | fanta | =N310300 | Glas=200, Dose=330 | ml
Zitronenlimonade | sprite gazoz | =N310400 | Glas=200, Dose=330 | ml
Orangensaft | portakal suyu | =F603600 | Glas=200 | ml
Apfelsaft | elma suyu | =F110600 | Glas=200 | ml
Apfelschorle | | =N256000 | Glas=200, Flasche=500 | ml
"""
