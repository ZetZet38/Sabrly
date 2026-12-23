"""Was nicht in die Lebensmittelliste kommt (Wunsch von Zeynel, 23.12.2026): Schwein, Blut, Gelatine, Pferd, Schnecken, Wild, alkoholische Getränke und alles,
wo Schwein üblich ist und der Name nichts anderes sagt (Frikadelle, Bockwurst, Leberknödel, Rinderroulade mit Speckfüllung …).
Im Zweifel fliegt es raus. Fisch, Meeresfrüchte, Wachtel, Taube und Speisen mit Alkohol (Tiramisu …) bleiben, ebenso alkoholfreies Bier. Was wegfällt, zeigt: python3 dev/essen/bauen.py --raus <xlsx>"""
import re
R=lambda s:re.compile(s)
# Wurst und Aufschnitt (BLS-Gruppe W): fast alles mit Schwein, darum nur diese
WURST=set('W005000 W145000 W147000 W212000 W212032 W216100 W222700 W222772 W222782 W223100 W223172 W223182 W273100 W288100 W288132 W288162 W288182 W520000 W520032 W540000 W561000 W641100 W875100'.split())
PFLANZE=R(r'[Vv]egetar|[Vv]egan|Soja|Tofu')
IMMER=R(r'[Ss]chwein(?!sohren \(Bl)|(?<!ohne )[Ss]peck|[Ss]chinken|Kasseler|Eisbein|Spanferkel|Pork|Bacon|Prosciutto|Salame|Carbonara|Griebe|\bBlut(?!orange)|Blutwurst|[Gg]elatine|Aspik|[Ss]ülz|sulze?\b|'
 r'(Wein|Ananas|Frucht|Johannisbeer)gelee|in Gelee|Buttermilchgelee|Fruchtgummi|Marshmallow|\bPferd|^Schnecken\b(?!nudel)|Froschschenkel|^Wild(brühe|kraftbrühe|klößchen|suppe|sauce|ragout|gulasch|frikadellen|paste)|Wildsauce|Wildbrühe|Pökelnacken|Saumagen|Mettwürst')
WURSTIG=R(r'[Ww]urst|[Ww]ürst|[Ss]alami|Mortadella|Fleischkäse|Leberkäse|Knacker|[Cc]abanossi|Brät')
HACK=R(r'[Hh]ackfleisch|Hackbraten|[Ff]rikadelle|Fleischfüllung|Fleischk(üchlein|löße|lößchen)|Fleischklops')
TIER=R(r'Rind(er)?hack|Rindfleisch|Kalbfleisch|Lammfleisch|Hammelfleisch|Puten|Hähnchen|Geflügel|[Ff]isch\w*frikadelle|Fischfrikadelle|^(Rind|Kalb|Schaf|Lamm) (Hackfleisch|Frikadelle)|aus Rind|mit Rind')
# Gerichte, in die üblicherweise Schwein oder Speck gehört, ohne dass es im Namen steht
UEBLICH=R(r'^Hot Dog|Gyros|Königsberger Klopse|Hascheesuppe|Geröstel|Berner Rösti|Maultaschen Schwäbische|Serbisches Reisfleisch|^Paella|Labskaus|Boeuf a la mode|Cordon bleu|^(Rinder|Kalbs)roulade|Rinderroulade|Leber(spätzle|reis|risotto|pastete|pudding|knödel|klößchen|klöße)|'
 r'Chili con carne einfach|Schaschlik|Fleischspieß|Innereiengericht|Kalbskäse|^(Enten|Gänseleber|Hähnchen|Hackfleisch|Kalbfleisch)pastete|^Pastete von|Kalbfleischpudding|Moussaka|Fleischsalat(?! \(Rind)|Frühstücksfleisch|Strammer Max|Toast Hawaii|Lorraine|lothringisch|Elsässer')
# Wild: nur bei Fleisch und Gerichten, „Rehrücken“ gibt es auch als Kuchen und „Hasel…“ ist eine Nuss
WILD=R(r'^(Kaninchen|Wildkaninchen|Hirsch|Reh|Hase(?!l)|Rentier|Elch|Fasan|Rebhuhn|Wildente)')
OHNE=R(r'alkoholfrei|0,0 %|Malzgetränk')
def raus(code,name):
    """Grund, warum ein BLS-Eintrag wegfällt, sonst None"""
    if code[0]=='W': return None if code in WURST else 'Wurst'
    if code[0]=='P' and not OHNE.search(name) or code[0]=='N' and 'mit Alkohol' in name: return 'Getränk mit Alkohol'
    if PFLANZE.search(name): return None
    if code[0] in 'UVXY' and WILD.search(name): return 'Wild'
    if IMMER.search(name): return 'nicht halal'
    if WURSTIG.search(name) and not re.search(r'Rindswurst|Geflügel|Puten',name): return 'Wurst'
    if HACK.search(name) and (not TIER.search(name) or re.search(r'Rind/Schwein|gemischt',name)): return 'Hackfleisch ohne Angabe'
    if UEBLICH.search(name): return 'üblich mit Schwein'
    return None
# Namen, die nach Schwein klingen, aber Gebäck sind
NAMEN={'Schweineohren/Schweinsohren (Blätterteig)':'Palmier (Blätterteiggebäck)'}
