"""Baut essen/lebensmittel-<N>.json: Alltagsliste, türkische Gerichte und den ganzen Bundeslebensmittelschlüssel.
Aufruf: python3 dev/essen/bauen.py <BLS_4_0_Daten_2025_DE.xlsx>   (kostenlos auf blsdb.de, nicht im Repo; braucht openpyxl)
        python3 dev/essen/bauen.py --pruefen <xlsx>               zeigt alle Gerichte mit Werten, schreibt nichts
        python3 dev/essen/bauen.py --raus <xlsx>                  zeigt, was halal.py aussortiert (Schwein, Gelatine …), schreibt nichts
        python3 dev/essen/bauen.py --sorten <xlsx>                zeigt, was sorten.py zusammenfasst, schreibt nichts
Format von b: Zeilen „Code|Name|8 Werte“. „Sorte¦Rest“ beginnt eine Sorte mit mehreren Fassungen, „¦Rest“ gehört zur Sorte darüber,
„@7¦Sorte¦Rest“ hängt sie an das siebte Alltagslebensmittel (ab 0 gezählt).
Ändert sich der Inhalt, N hochzählen: hier, EFILE in essen-daten.js und FESTE in sw.js."""
import json,os,re,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from alltag import LISTE
from gerichte_aus import AUS
from halal import raus,NAMEN
from sorten import sorten,rang,ALLEIN
try: from gerichte_haus import HAUS
except ImportError: HAUS=''
HIER=os.path.dirname(os.path.abspath(__file__))
ZIEL=os.path.join(HIER,'..','..','essen','lebensmittel-3.json')
QUELLE='Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0 – Deutsche Nährstoffdatenbank. Karlsruhe. DOI: 10.25826/Data20251217-134202-0. Lizenz CC BY 4.0. Werte gerundet; Alltagsnamen und Gerichte von Sabrly.'
# Zeynels Familie kocht mit mehr Öl und Butter als in Rezepten steht: zugegebenes Fett zählt überall ein Viertel mehr
FETT=1.25
FETTE={'oel','olivenoel','butter','margarine','bschmalz'}
# Spalten im BLS: kcal, Protein, Kohlenhydrate, Zucker, Fett, gesättigt, Ballaststoffe, Salz
SP=[6,12,18,219,15,246,21,120]
# Zutaten der Gerichte: BLS-Code …
ZC=dict(oel='Q320000',olivenoel='Q120000',butter='Q630000',bschmalz='Q683000',margarine='Q400000',mehl='C214100',griess='C218000',staerke='C446000',reis='C352000',reis_g='C352032',bulgur='C119100',nudeln='E401000',weizen='C111000',
 hack='U010100',kalb='U030100',rind_g='U151100',rind_ro='U281100',rind_ke='U281162',lamm='U867100',lamm_f='U837100',hahn_b='V416100',hahn_m='V421072',hahn_s='V4A5100',leber='V531100',kutteln='V551132',wurst='W212000',makrele='T107172',muschel='T792132',
 ei='E111100',milch='M111300',joghurt='M141300',joghurt10='M141500',feta='M012200',sahne='M173800',zwiebel='G480100',knob='G490100',tomate='G561100',mark='R160000',passata='R161200',paprika='G541100',paprika_r='G543100',aubergine='G510100',zucchini='G582100',spinat='G211100',okra='G530100',
 lauch='G470100',kohl='G342100',kartoffel='K110100',kartoffel_g='K110132',kartoffel_b='K110162',karotte='G620100',bohnen_gr='G710100',erbsen='G760232',linse_r='H730000',linse='H725100',kicher='G770400',kicher_g='G770432',bohne_g='H740132',gurke='G520100',petersilie='G250100',zitrone='F601600',mais='G570902',salat='G103100',
 zucker='S111000',honig='S120000',konf='S132000',sesam='H420100',tahin='Q901000',pekmez='S157000',walnuss='H120100',pistazie='H250100',haselnuss='H130100',rosine='F840100',aprikose='F201400',biskuit='D077002',blaetter='D072000',fladen='B782100',weissbrot='B311000',pommes='X654042',mayo='Q991000',ketchup='R141100',
 oliven='H520800',wasser='N110000',salz='R111000')
# … oder übliche Werte von Etiketten, wenn der BLS nichts Passendes hat: kcal, Protein, Kohlenhydrate, Zucker, Fett, gesättigt, Ballaststoffe, Salz
ZW=dict(falafel=[290,11,29,3,14,1.8,6.5,1.3],doner_r=[238,25,3,.5,14.5,6.5,0,1.5],doner_h=[215,23,3,.5,12.5,3.5,0,1.5],lavas=[300,8.5,52,2,6,1,2.5,1.3],yufka=[285,8.5,59,1,1.5,.3,2.5,1.2],kadayif=[300,8.5,63,1.5,1,.2,2.5,.3],bazlama=[235,7.5,47,2,1.5,.3,2.5,1.2],
 sucuk=[390,20,2,.8,33.5,14.5,0,3.2],pastirma=[142,27,1.5,.5,3.5,1.6,0,5.5],kasar=[330,24,1.5,1,25.5,17,0,1.9],kkaese=[290,21,1.5,1,22,14.5,0,.4],hellim=[325,22,2,1.5,25.5,17,0,2.7],tulum=[340,23,2,1,27,17.5,0,3.5],bpeynir=[240,14.5,2,2,19,12.5,0,3],kaymak=[570,2.5,3,3,61,40,0,.1],
 lamm_s=[225,25,0,0,14,6,0,1.2],adana=[250,17.5,2,1,19,9,.3,1.8],kofte=[255,19,5,1,17.5,7.5,.5,1.6],kokorec=[300,18,1,0,25,11,0,1.8],cigkofte=[170,4.5,29,3,4,.6,4,1.8],granat=[270,.5,66,50,0,0,.3,.3],sirup=[270,0,67.5,67.5,0,0,0,0],helva=[570,13,42,35,39,6.5,4.5,.2],lokum=[350,.3,87,70,.3,.1,.5,.05],dondurma=[175,3.5,24,22,7,4.5,.3,.1],
 weinblatt=[70,4,8,1,2,.3,7,3],tarhana=[330,13,62,6,3,1,5,5],nohutleb=[370,20,58,4,6,.7,12,.1],kaffee_p=[10,1,1,0,0,0,0,0],ayran=[35,1.8,2.6,2.6,1.9,1.2,0,.5],salgam=[5,.2,.8,.3,0,0,.2,1.6],boza=[93,1.1,21.3,13,.3,.1,.6,.02],gazoz=[36,0,8.9,8.9,0,0,0,.01])

def bls(pfad):
    """alle Lebensmittel: Code -> (Name, 8 Werte). Spuren (<LOD, <LOQ, TR) zählen als 0, fehlende Angaben bleiben unbekannt."""
    if pfad.endswith('.json'): zeilen=json.load(open(pfad))['r']
    else:
        import openpyxl
        blatt=openpyxl.load_workbook(pfad,read_only=True).worksheets[0]
        zeilen=[list(r) for i,r in enumerate(blatt.iter_rows(values_only=True)) if i and r[0]]
    def zahl(x):
        if isinstance(x,(int,float)): return float(x)
        s=str(x or '').strip()
        if 'LO' in s or s=='TR': return 0.0
        try: return float(s.replace(',','.'))
        except ValueError: return None
    return {r[0]:(str(r[1]).strip(),[zahl(r[i]) for i in SP]) for r in zeilen}
def rund(v): 
    return [None if x is None else round(x) if i==0 else round(x,2) if i==7 else round(x,1) for i,x in enumerate(v)]
teile=lambda s,t=',':[x.strip() for x in s.split(t) if x.strip()]
def stuecke(s):
    r=[]
    for x in teile(s):
        n,g=x.rsplit('=',1); r.append([n.strip(),float(g) if '.' in g else int(g)])
    return r

def alltag(B):
    out=[]
    for z in LISTE.strip().split('\n'):
        p=[x.strip() for x in z.split('|')]; p+=['']*(5-len(p))
        zs=[]
        for x in teile(p[2]):
            n,c=x.rsplit('=',1); c=c.strip(); assert c in B and not raus(c,B[c][0]),(p[0],c); zs.append([n.strip(),c,rund(B[c][1])])
        out.append([p[0],p[1],'ml' if p[4]=='ml' else 'g',zs,stuecke(p[3])])
    assert len({x[0] for x in out})==len(out),'Name doppelt'
    return out
def gericht(z,B):
    p=[x.strip() for x in z.split('|')]; p+=['']*(9-len(p))
    kid,name,de,syn,zut,gew,port,kcal,einh=p[:9]
    summe=[0.0]*8; gramm=0
    for x in teile(zut):
        n,g=x.rsplit(' ',1); g=float(g)
        if n in FETTE: g*=FETT
        v=ZW[n] if n in ZW else B[ZC[n]][1]
        gramm+=g; summe=[None if a is None or b is None else a+b*g/100 for a,b in zip(summe,v)]
    w=float(gew) if gew else gramm
    if gew: w+=sum(float(x.rsplit(' ',1)[1])*(FETT-1) for x in teile(zut) if x.rsplit(' ',1)[0] in FETTE)
    v=rund([None if x is None else x/w*100 for x in summe])
    lo,hi=(float(x) for x in kcal.split('-')) if kcal else (0,9e9)
    return [kid,name,de,syn,v,stuecke(port),einh or 'g'],lo,hi,w
def gerichte(B,zeigen=False):
    out=[];auffaellig=0
    for z in (HAUS.strip()+'\n'+AUS.strip()).strip().split('\n'):
        g,lo,hi,w=gericht(z,B); k=g[4][0]; ok=lo<=k<=hi*1.1; auffaellig+=not ok
        if zeigen: print(('   ' if ok else '!! ')+f"{g[1][:34]:34} {k:4} kcal/100g  P{g[4][1]} K{g[4][2]} F{g[4][4]} Salz {g[4][7]}  Portion {g[5][min(1,len(g[5])-1)]} = {round(k*g[5][min(1,len(g[5])-1)][1]/100)} kcal   (veröffentlicht {lo:.0f}-{hi:.0f})")
        assert None not in g[4],(g[0],g[4]); out.append(g)
    assert len({g[0] for g in out})==len(out),'Kennung doppelt'
    print(len(out),'Gerichte,',auffaellig,'außerhalb der veröffentlichten Spanne')
    return out
if __name__=='__main__':
    zeigen='--pruefen' in sys.argv; pfad=[x for x in sys.argv[1:] if not x.startswith('--')][0]
    B=bls(pfad); T=gerichte(B,zeigen); A=alltag(B)
    if zeigen: sys.exit()
    weg={c:(raus(c,n),n) for c,(n,v) in B.items() if raus(c,n)}
    if '--raus' in sys.argv: print('\n'.join(f'{g}: {c} {n}' for c,(g,n) in sorted(weg.items(),key=lambda x:(x[1][0],x[0])))); sys.exit()
    B={c:(NAMEN.get(n,n),v) for c,(n,v) in B.items() if c not in weg}; print(len(weg),'aussortiert')
    f=lambda x:'' if x is None else ('%g'%x)
    B={c:(re.sub(r'\s+',' ',n).replace('|','/').replace('¦','/'),v) for c,(n,v) in B.items()}
    im={z[1]:i for i,a in enumerate(A) for z in a[3]}; zeilen=[]; reihen=0
    namen={a[0]:i for i,a in enumerate(A)}
    for s,L in sorten(B):
        an={im[c] for c in L if c in im} or ({namen[s]} if s in namen else set()); R=sorted([c for c in L if c not in im],key=lambda c:rang(B[c][0][len(s):]))
        if not R: continue
        if len(an)>1 and '--sorten' in sys.argv: print('!! mehrere Alltagsnamen:',[A[i][0] for i in an])
        # nur an das Alltagslebensmittel, dessen erste Fassung hier vorkommt (oder das genauso heißt): Rührei bleibt neben Ei stehen
        ja=len(an)==1 and A[min(an)][0] not in ALLEIN and (A[min(an)][3][0][1] in L or s==A[min(an)][0])
        haken=f'@{min(an)}¦' if ja else ''; reihen+=not haken
        if '--sorten' in sys.argv: print((A[min(an)][0]+' << ' if haken else '')+s,len(R),':',' | '.join(B[c][0][len(s):].strip(', ') or '–' for c in R))
        for i,c in enumerate(R):
            n=B[c][0]; assert n.startswith(s),(n,s)
            zeilen.append('|'.join([c,n if len(R)==1 and not haken else (haken+s if not i else '')+'¦'+n[len(s):]]+[f(x) for x in rund(B[c][1])]))
    if '--sorten' in sys.argv: sys.exit()
    b='\n'.join(zeilen); print(reihen,'Sorten')
    s=json.dumps(dict(q=QUELLE,a=A,t=T,b=b),ensure_ascii=False,separators=(',',':'))
    open(ZIEL,'w',encoding='utf-8').write(s); print(len(A),'Alltag,',len(B),'BLS,',len(s.encode()),'Bytes')
