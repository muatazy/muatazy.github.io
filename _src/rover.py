"""Draw an illustrative chassis with orthographic projection. Units are illustrative."""
from math import sin, cos, tau
from pathlib import Path

parts = ['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 540">
<defs>
<linearGradient id="plate" x2="0.7" y2="1"><stop stop-color="#3c5465"/><stop offset="1" stop-color="#15202c"/></linearGradient>
<linearGradient id="edge"><stop stop-color="#314659"/><stop offset=".35" stop-color="#101c29"/><stop offset=".8" stop-color="#405567"/><stop offset="1" stop-color="#14202d"/></linearGradient>
<linearGradient id="rubber" x2="0.8" y2="1"><stop stop-color="#273747"/><stop offset=".55" stop-color="#141f2a"/><stop offset="1" stop-color="#0c141c"/></linearGradient>
<radialGradient id="shadow"><stop stop-color="#000" stop-opacity=".9"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
</defs>''']
add=parts.append
mint='#6aefd0'
rim='#93abb9'
ink='#091119'
def xy(point):
    x,y,z=point
    return (320+.82*x-.57*y,327+.345*x+.495*y-.798*z)
def line(points, color, width=1, fill='none', extra=''):
    coords=' '.join('%.1f,%.1f'%xy(p) for p in points)
    add(f'<polyline points="{coords}" stroke="{color}" stroke-width="{width}" fill="{fill}" stroke-linejoin="round" {extra}/>')
def ring(center,r,face='xy',n=64):
    x,y,z=center
    for i in range(n+1):
        u,v=r*cos(tau*i/n), r*sin(tau*i/n)
        yield (x+u,y+v,z) if face=='xy' else (x+u,y,z+v)
def disk(center,r,fill,stroke=rim,face='xy',width=1):
    line(ring(center,r,face),stroke,width,fill)
def column(x,y,z,r,h,top,wall='url(#edge)',edge=rim):
    a=list(ring((x,y,z),r))
    b=list(ring((x,y,z+h),r))
    disk((x,y,z),r,wall,ink)
    line(a[58:]+a[:27]+(b[58:]+b[:27])[::-1],edge,.65,wall)
    disk((x,y,z+h),r,top,edge)
def deck(z,h,w,l,cut,top):
    points=[(-l,-w+cut),(-l+cut,-w),(l-cut,-w),(l,-w+cut),(l,w-cut),(l-cut,w),(-l+cut,w),(-l,w-cut)]
    for i in (6,5,4,3,2):
        p,q=points[i:i+2]
        line([(*p,z),(*q,z),(*q,z+h),(*p,z+h),(*p,z)],'#7c98a8',.85,'url(#edge)')
    line([(*p,z+h) for p in points+[points[0]]],rim,1.3,top)
def wheel(y):
    for side in (y-28,y+28):
        disk((0,side,91),91,'url(#rubber)','#577080','xz')
    for j in range(32):
        a,b=1.02+j*tau/32,1.02+(j+.83)*tau/32
        def loc(t,d,r=94):
            return r*cos(t),d,91+r*sin(t)
        if j<16:
            line([loc(a,y-28),loc(a,y+28),loc(b,y+28),loc(b,y-28),loc(a,y-28)],'#587080',.85,'#233443' if j<9 else ink)
            line([loc(a+.067,y-23),loc(a+.106,y),loc(a+.067,y+24)],'#8da3ad',.6)
        line([loc(a,y+29),loc(a,y+29,82),loc(b,y+29,82),loc(b,y+29),loc(a,y+29)],'#455b6f',.6,'#172430')
    for r,c,edge in [(78,ink,'#45596a'),(64,'url(#plate)',rim),(56,ink,mint),(39,'url(#edge)',rim),(24,'#12202b',rim),(13,mint,ink)]:
        disk((0,y+30,91),r,c,edge,'xz',1.5)
    for k in range(8):
        a=tau*k/8
        disk((47*cos(a),y+31,91+47*sin(a)),3.5,rim,ink,'xz')
add('<g opacity=".6">')
for k in range(-12,13):
    for s in [1,-1]:
        pts=[(k*36,j,0) if s==1 else (j,k*36,0) for j in [-470,470]]
        line(pts,'#345264',.62)
for r in [222,252]:
    line(ring((0,0,0),r),'#5a8e99',1,extra='stroke-dasharray="5 6"')
add('</g><ellipse cx="320" cy="344" rx="266" ry="144" fill="url(#shadow)"/>')
for y in (-136,136):
    line([(-365,y,0),(340,y,0)],mint,1,extra='stroke-dasharray="8 7" opacity=".6"')
wheel(-136)
column(127,0,12,21,48,ink)
deck(54,30,103,174,39,'url(#plate)')
for x in (-132,132):
    for y in (-65,65):
        column(x,y,84,11,11,'#627889')
        column(x,y,95,12,5,mint,mint,mint)
        column(x,y,100,11,54,ink)
deck(114,16,86,105,14,'#122e35')
deck(154,14,108,178,46,'url(#plate)')
deck(168,3,99,166,42,'#182733')
for x in (-136,136):
    for y in (-55,55):
        column(x,y,171,6,3,ink)
        line([(x-3,y,175),(x+3,y,175)],rim)
for x in (-127,79):
    for j in range(6):
        k=x+j*7
        line([(k,-32,172),(k,32,172)],'#536879',4)
        line([(k,-32,173),(k,32,173)],ink,3)
for y in (-35,0,35):
    line([(179,y-12,162),(179,y+12,162)],mint,4)
for z,r,h,t,w in [(171,74,9,'url(#plate)','url(#edge)'),(180,59,19,ink,'url(#edge)'),(199,57,23,ink,ink),(222,59,4,mint,mint),(226,60,13,'url(#plate)','url(#edge)'),(239,46,4,'#142430','url(#edge)')]:
    column(-19,0,z,r,h,t,w)
for a in [0,.22,.44,.66,.88,1.10,1.32,1.54,1.76]:
    line([(-19+58*cos(a),58*sin(a),208),(-19+58*cos(a+.08),58*sin(a+.08),208)],mint,2)
disk((-19,0,244),35,'#1b2d38','#597488')
disk((-19,0,245),11,ink,mint)
wheel(136)
for point,via,end,label in [((-19,0,246),(357,55),(501,55),'01  /  LiDAR'),((0,166,91),(134,345),(35,345),'02  /  L'),((171,0,165),(532,242),(604,242),'03  /  +X')]:
    x,y=xy(point)
    u,v=via
    m,n=end
    add(f'<circle cx="{x}" cy="{y}" r="3.7" fill="{mint}"/><path d="M{x} {y} L{u} {v} {m} {n}" fill="none" stroke="{mint}" stroke-width="1"/>')
    add(f'<text x="{min(m,u)+2}" y="{n-10}" fill="#b3d7d8" font-size="13" font-family="monospace">{label}</text>')
add('</svg>')
(Path(__file__).resolve().parents[1]/'assets/rover.svg').write_text('\n'.join(parts))
