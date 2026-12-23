"""Draws the app's apron artwork: a generic twin-jet seen from above, and the apron behind the page titles."""
def mirror(pts): return pts+[(-x,y) for x,y in reversed(pts)]
P=lambda pts:'M'+' L'.join(f'{x:g},{y:g}' for x,y in pts)+'Z'

FUSE=('M0,0 C9,2 15,16 18,34 C19.6,44 19.8,54 19.8,64 L19.8,262 C19.8,292 14,326 6,362 C4.500,370 2.500,376 0,378 '
      'C-2.500,376 -4.500,370 -6,362 C-14,326 -19.8,292 -19.8,262 L-19.8,64 C-19.8,54 -19.6,44 -18,34 C-15,16 -9,2 0,0Z').replace('.500','.5')
WING=[(16,112),(24,122),(168,206),(178,214),(180,224),(172,224),(70,196),(20,200),(16,206)]
TAIL=[(6,312),(12,318),(62,346),(66,354),(62,358),(10,352),(4,356)]
def side(pts,s): return P([(x*s,y) for x,y in pts])
def engine(s): 
    x=57*s
    return f'<path class="e" d="M{x-10:g},112 Q{x:g},105 {x+10:g},112 L{x+11:g},140 L{x+7:g},166 L{x-7:g},166 L{x-11:g},140Z"/><path class="lip" d="M{x-9.5:g},113 Q{x:g},106.500 {x+9.5:g},113" />'.replace('.500','.5')
def plane():
    o=''
    for s in(1,-1):
        o+=engine(s)+f'<path class="w" d="{side(WING,s)}"/>'
        o+=f'<path class="d" d="M{26*s},190 L{70*s},188 L{165*s},218 M{34*s},134 L{160*s},208 M{96*s},192 L{98*s},202 M{128*s},202 L{130*s},213"/>'
        o+=f'<path class="w" d="{side(TAIL,s)}"/><path class="d" d="M{14*s},346 L{58*s},353"/>'
        o+=f'<path class="tip" d="M{168*s},206 L{178*s},214 L{180*s},224 L{174*s},224Z"/>'
    o+=f'<path class="f" d="{FUSE}"/><path class="sh" d="M8,40 C12,60 12.500,100 12.500,262 C12.500,300 8,336 3,366 C10,336 19.800,300 19.800,262 L19.800,64 C19.800,48 17,30 12,18Z"/>'.replace('.500','.5').replace('.800','.8')
    o+='<path class="g" d="M-10.500,21 Q0,13 10.500,21 L12.500,28 Q0,20 -12.500,28Z"/>'.replace('.500','.5')
    o+='<path class="d" d="M0,16 L0,21 M-19.8,92 H-14 M19.8,92 H14 M-19.8,238 H-14 M19.8,238 H14"/>'
    o+='<path class="fin" d="M0,290 C2.2,310 2.6,350 1.6,374 L-1.6,374 C-2.6,350 -2.2,310 0,290Z"/>'
    return o
SHADOW=lambda dx,dy:f'<g transform="translate({dx},{dy})" class="shadow">'+''.join(f'<path d="{d}"/>' for d in [FUSE]+[side(q,s) for q in(WING,TAIL) for s in(1,-1)])+'</g>'
CSS='''.f{fill:#fdfdfc}.w{fill:#e6e9eb}.e{fill:#a9b2b9}.lip{fill:none;stroke:#8d969d;stroke-width:3}.g{fill:#1b2126}.d{fill:none;stroke:#b3bbc1;stroke-width:1.4}.tip{fill:#aab3ba}.sh{fill:#c9cfd4;opacity:.65}.fin{fill:#7f8a92}
.shadow{fill:#14171a;opacity:.22}'''
DARK='''@media (prefers-color-scheme:dark){.f{fill:#d5dadd}.w{fill:#aeb6bc}.e{fill:#8b959c}.d{stroke:#848e95}.sh{fill:#9da6ac}.tip{fill:#7d878e}.shadow{opacity:.5}}'''

# 1. the aircraft on its own, nose to the left (it taxis towards the stand box)
open('img/aircraft.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 392 376"><style>{CSS}{DARK}</style><g transform="translate(4,184) rotate(-90)">{SHADOW(-7,5)}{plane()}</g></svg>')

# 2. apron with terminal pier, jet bridges, stands and taxi line, anchored to the right
W,H=900,440
def stand(x,num):
    s=.5; top=128
    erl=f'M{x-30},{top-26} H{x+30} V{top+34} L{x+112},{top+92} V{top+216} H{x-112} V{top+92} L{x-30},{top+34}Z'
    b=f'<path class="erl" d="{erl}"/>'
    b+=f'<path class="k" d="M{x},{top+70} V445"/><path class="y" d="M{x},{top+70} V445"/>'
    b+=f'<g transform="translate({x},{top}) scale({s})">{SHADOW(8,8)}{plane()}</g>'
    b+=f'<path class="bridge" d="M{x-64},66 L{x-60},{top+36} L{x-12},{top+48}"/><path class="bridge2" d="M{x-64},66 L{x-60},{top+36} L{x-12},{top+48}"/><circle class="rot" cx="{x-60}" cy="{top+36}" r="11"/>'
    b+=f'<rect class="kbox" x="{x-24}" y="362" width="48" height="40"/><rect class="ybox" x="{x-19}" y="367" width="38" height="30"/><text class="n" x="{x}" y="391" text-anchor="middle">{num}</text>'
    b+=f'<path class="esl" d="M{x+36},{top-20} H{x+96} V{top+50}"/>'
    return b
term='<rect class="tshadow" x="250" y="6" width="660" height="68"/><rect class="roof" x="250" y="-10" width="660" height="72"/><path class="roofl" d="M250,48 H910 M'+' M'.join(f'{x},-10 V48' for x in range(290,900,40))+'"/>'+''.join(f'<rect class="sky" x="{x}" y="8" width="46" height="18"/>' for x in range(302,880,80))
apron=term+stand(420,27)+stand(700,28)
ACSS=CSS+'''.j{stroke:#b9bec2;stroke-width:1.5}.erl{fill:none;stroke:#e3301c;stroke-width:3.500}.k{fill:none;stroke:#14171a;stroke-width:9}.y{fill:none;stroke:#ffe01b;stroke-width:4.500}.roof{fill:#8e979e}.roofl{fill:none;stroke:#7b858c;stroke-width:1.5}.sky{fill:#dfe6ea}.tshadow{fill:#14171a;opacity:.2}
.bridge{fill:none;stroke:#6f7a82;stroke-width:15;stroke-linejoin:round}.bridge2{fill:none;stroke:#e9edef;stroke-width:10;stroke-linejoin:round}.rot{fill:#e9edef;stroke:#6f7a82;stroke-width:2.500}.kbox{fill:#14171a}.ybox{fill:#ffe01b}.n{font:800 25px Overpass,Arial,sans-serif;fill:#14171a}.esl{fill:none;stroke:#fff;stroke-width:3;stroke-dasharray:14 8}.abl0{stroke:#fff;stroke-width:10}.abl{stroke:#e3301c;stroke-width:6}'''.replace('.500','.5')
ADARK=DARK[:-1]+'.j{stroke:#30373d}.roof{fill:#454f57}.roofl{stroke:#3a434a}.sky{fill:#f6d98a}.bridge{stroke:#20262b}.bridge2,.rot{fill:none;stroke:#8c969d}.rot{fill:#8c969d}.esl,.abl0{stroke:#c9cfd4}}'
open('img/apron.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><style>{ACSS}{ADARK}</style>{apron}</svg>')
print('art written')
