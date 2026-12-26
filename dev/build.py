# Baut ../index.html aus dev/src/ (Aufruf von überall: python3 dev/build.py).
# shell.html ist das Gerüst, die Styles und Skripte werden in dieser Reihenfolge eingesetzt.
import hashlib,os
HERE=os.path.dirname(os.path.abspath(__file__))
SRC=os.path.join(HERE,'src')
CSS=['app','kompass','training','komplexe','week','essen','kalender','bars']
JS=['symbole','core','store','abgleich','essen-daten','kalender-daten','kompass-daten','views','bewegung','gebet','uebungen','training','training-seiten','laufen','training-aktionen','komplexe','rueckblick','einstellungen','widgets','mitteilungen','kompass','foto','scanner','essen','kalender','wasser','bedienung']
read=lambda *p:open(os.path.join(SRC,*p),encoding='utf-8').read()
s=read('shell.html')
for mark,text in [('/*{{css}}*/',''.join(read('css',n+'.css') for n in CSS)),('/*{{js}}*/',''.join(read('js',n+'.js') for n in JS))]:
    assert s.count(mark)==1,mark
    s=s.replace(mark,text)
# Kennung der Fassung: So merkt eine offene App, dass es eine neue gibt (bedienung.js)
mark='<meta charset="utf-8">'
assert s.count(mark)==1,mark
s=s.replace(mark,mark+'\n<meta name="fassung" content="'+hashlib.sha1(s.encode()).hexdigest()[:10]+'">')
open(os.path.join(os.path.dirname(HERE),'index.html'),'w',encoding='utf-8').write(s)
print('gebaut',len(s))
