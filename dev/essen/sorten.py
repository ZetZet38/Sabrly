"""Fasst den Bundeslebensmittelschlüssel zu Sorten zusammen (Wunsch von Zeynel, 23.12.2026): In der Suche steht je Sorte eine Zeile
(„Weizenbrötchen“), Zusätze und Zubereitung (Sesam, Mohn, roh, gekocht …) wählt man danach auf der Mengenseite. Entfernt wird nichts.
Der gemeinsame Anfang des Namens ist die Sorte; er endet vor dem ersten Komma, einer Klammer, „mit/ohne/in/aus …“ oder der Zubereitung."""
import re
from collections import defaultdict
ZUB=r'roh|gekocht|gegart|gargezogen|gedünstet|gedämpft|geschmort|gebraten|gebacken|gegrillt|frittiert|pochiert|geröstet|getoastet|tiefgefroren|getrocknet|gesalzen|geräuchert|mariniert|gesäuert|gezuckert|gesüßt|ungesüßt|gemahlen|abgetropft|Konserve|Präserve|paniert|natur|ungesalzen|blanchiert|gehackt|entkoffeiniert|angereichert|aromatisiert|laktosefrei|alkoholfrei|glutenfrei|vegan|eifrei|Trockenprodukt|Instantpulver|Halbfabrikat|gefüllt|ungefüllt|belegt|überbacken|gebunden|fettreduziert|fettarm|entrahmt|mind\.|max\.'
SCHNITT=re.compile(r',? \(|, | (?:mit|ohne|in|im|aus|von|vom|und|auf|zu|zum|nach) | (?='+ZUB.replace('mind\\.|max\\.','mind|max')+r')|(?<=[a-zäöüß]) (?=\d)')
def stamm(n):
    m=SCHNITT.search(n,3); return n[:m.start()] if m else n
def sorten(B):
    """Codes in Gruppen: [(Sorte, [Code …])], Reihenfolge wie im BLS (erst das Lebensmittel, dann Gerichte daraus)."""
    G=defaultdict(list)
    for c in sorted(B): G[stamm(B[c][0])].append(c)
    out=[]
    for s,L in G.items():
        if len(L)>1: # gemeinsamer Anfang darf länger sein: „Rind Steak (Rücken)“
            W=[re.findall(r'\S+',B[c][0]) for c in L]; k=0
            while all(len(w)>k for w in W) and len({w[k] for w in W})==1: k+=1
            if all(len(w)>k for w in W) and len({w[k].rstrip(',') for w in W})==1: k+=1
            t=' '.join(W[0][:k]).rstrip(',')
            if len(t)>len(s) and t.count('(')==t.count(')') and not re.search(r' (mit|ohne|in|im|aus|von|und|auf|zu|nach)$',t): s=t
        out.append((s,L))
    return out
# Reihenfolge der Fassungen: ohne Zusatz, roh, zubereitet, dann Konserve und Getrocknetes, zuletzt Tiefgefrorenes (sonst wie im BLS)
def rang(r):
    r=r.strip(', '); return 0 if not r else 1 if r=='roh' else 4 if r=='tiefgefroren' else 5 if 'tiefgefroren' in r else 3 if re.search('Konserve|Präserve|getrocknet|Pulver',r) else 2
# Alltagsnamen, die selbst schon eine Fassung meinen: Die übrigen Fassungen bleiben eine eigene Zeile („Thunfisch“ neben „Thunfisch, Dose“)
ALLEIN={'Thunfisch, Dose','Mais, Dose','Dattel, getrocknet','Joghurt, 1,5 %','Joghurt, 3,5 %','Joghurt, 10 %','Frikadelle, Rind','Putenschnitzel, paniert','Nudeln Bolognese','Gewürzgurke','Paprika'}
