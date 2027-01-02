"""Monatsanfänge des islamischen Kalenders nach der Regel von Istanbul 2016, der auch Diyanet folgt (dort stehen die Termine amtlich: vakithesaplama.diyanet.gov.tr, Dini Günler).
Ein Monat beginnt am Tag nach dem Abend, an dem die Mondsichel irgendwo auf der Erde vor 24 Uhr Weltzeit zu sehen ist: Abstand zur Sonne mindestens 8 Grad, Höhe bei Sonnenuntergang mindestens 5 Grad.
Erst nach 24 Uhr Weltzeit zählt sie nur über dem amerikanischen Festland und nur, wenn der Neumond vor der Morgendämmerung in Neuseeland war.

diyanet.json = die amtlichen Listen 2022 bis 2035 (abgelesen am 01.01.2027): [Tag, Jahr, Monat, Tag im islamischen Kalender, Name in Sabrly]. Sie gehen immer vor.
In drei Grenzfällen ist Diyanet einen Tag früher dran als diese Rechnung. Ab 2036 ist darum ein Tag Abweichung möglich: Gibt es neue Listen, diyanet.json ergänzen und neu ausgeben.

    pip install ephem && python3 dev/kalender/hidschra.py      vergleicht und gibt HMON für dev/src/js/kalender-daten.js aus (1 = 30 Tage, 0 = 29 Tage)
"""
import datetime as D, json, math, os
import ephem
from multiprocessing import Pool
deg=math.degrees
def sterne(t):
    g=ephem.Moon(t); s=ephem.Sun(t); return deg(ephem.separation((g.g_ra,g.g_dec),(s.g_ra,s.g_dec)))
def sicht(tag, neu):
    ende=ephem.Date(D.datetime(tag.year,tag.month,tag.day)+D.timedelta(days=1))
    # Morgendaemmerung (18 Grad) in Neuseeland am naechsten Ortstag, also noch am UT-Tag tag
    nz=ephem.Observer(); nz.lon='178'; nz.lat='-38.5'; nz.pressure=0; nz.horizon='-18'; nz.date=ephem.Date(D.datetime(tag.year,tag.month,tag.day,10))
    fajr=nz.next_rising(ephem.Sun(),use_center=True); vor=neu<fajr
    for lon in range(180,-181,-5):
        for lat in range(-60,61,5):
            o=ephem.Observer(); o.lon=str(lon); o.lat=str(lat); o.pressure=0; o.horizon='-0:50'
            o.date=ephem.Date(D.datetime(tag.year,tag.month,tag.day,12)-D.timedelta(hours=lon/15))
            try: s=o.next_setting(ephem.Sun())
            except Exception: continue
            spaet=s>=ende
            if spaet and not (vor and amerika(lat,lon)): continue
            if sterne(s)<8: continue
            o.date=s
            if deg(ephem.Moon(o).alt)>=5: return True
    return False
def amerika(la,lo): # grob das Festland
    if 15<=la<=60: return {15:-96,20:-103,25:-110,30:-115,35:-120,40:-124,45:-123,50:-126,55:-130,60:-145}[la]<=lo<={15:-90,20:-98,25:-98,30:-82,35:-77,40:-74,45:-62,50:-56,55:-60,60:-65}[la]
    return la in {10:0,5:0,0:0,-5:0,-10:0,-15:0,-20:0,-25:0,-30:0,-35:0,-40:0,-45:0,-50:0} and {10:-84,5:-77,0:-80,-5:-80,-10:-77,-15:-75,-20:-70,-25:-70,-30:-71,-35:-72,-40:-73,-45:-74,-50:-75}[la]<=lo<={10:-62,5:-52,0:-50,-5:-36,-10:-37,-15:-39,-20:-41,-25:-48,-30:-51,-35:-58,-40:-63,-45:-67,-50:-69}[la]
def eins(a):
    y,m,n=a; d=ephem.Date(n).datetime().date()
    for i in range(4):
        t=d+D.timedelta(days=i)
        if sicht(t,n): return y,m,t+D.timedelta(days=1)
VON,BIS=1446,1470
if __name__=='__main__':
    AMT=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'diyanet.json'),encoding='utf-8'))
    J=[];y,m=1443,1;n=ephem.next_new_moon('2021/8/1')
    while y<=BIS+1:
        J.append((y,m,float(n))); y,m=(y,m+1) if m<12 else (y+1,1); n=ephem.next_new_moon(n+1)
    with Pool() as p: A={(y,m):d for y,m,d in p.map(eins,J,chunksize=8)}
    tag=lambda y,m,d:A[y,m]+D.timedelta(days=d-1)
    anders=[a for a in AMT if tag(*a[1:4]).isoformat()!=a[0]]
    print('Amtliche Tage:',len(AMT),'· anders gerechnet:',len(anders)); [print('  ',a,tag(*a[1:4])) for a in anders]
    for g,y,m,d,_ in AMT: # Die amtlichen Termine gehen vor, gerechnet ist nur, was danach kommt
        if d==1: A[y,m]=D.date.fromisoformat(g)
    K=sorted(k for k in A if VON<=k[0]<=BIS+1); L=[(A[b]-A[a]).days for a,b in zip(K,K[1:]) if a[0]<=BIS]; assert set(L)=={29,30},set(L)
    print('HVON =',(VON,A[VON,1].isoformat())); print('HMON =',''.join(str(x-29) for x in L))
