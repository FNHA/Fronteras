# Dibuja los iconos de la aplicación (arte propio). pip install cairocffi
import cairocffi as c, math, os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../iconos')
def ic(n,name,m):
    s=c.ImageSurface(c.FORMAT_ARGB32,n,n);x=c.Context(s);x.scale(n/512,n/512)
    g=c.RadialGradient(256,200,40,256,256,380);g.add_color_stop_rgb(0,.17,.47,.62);g.add_color_stop_rgb(1,.04,.14,.25);x.set_source(g)
    if m:x.paint()
    else:
        for a,b,t in[(422,90,-90),(422,422,0),(90,422,90),(90,90,180)]:x.arc(a,b,90,math.radians(t),math.radians(t+90))
        x.close_path();x.fill()
    k=.72 if m else .92;x.translate(256,256);x.scale(k,k);x.translate(-256,-256)
    A=[(70,150),(150,85),(255,105),(262,190),(215,262),(240,330),(170,400),(95,350),(60,250)];B=[(255,105),(350,70),(445,140),(455,235),(345,250),(262,190)];C=[(262,190),(345,250),(455,235),(420,350),(330,425),(240,330),(215,262)]
    def P(p):
        x.move_to(*p[0]);[x.line_to(*q) for q in p[1:]];x.close_path()
    x.set_line_join(c.LINE_JOIN_ROUND);x.set_line_width(34);x.set_source_rgba(.55,.85,.9,.35)
    for p in(A,B,C):P(p);x.stroke()
    for p,q in((A,(.88,.2,.3)),(B,(.96,.65,.14)),(C,(.2,.5,1))):P(p);x.set_source_rgb(*q);x.fill_preserve();x.set_line_width(11);x.set_source_rgb(1,.96,.85);x.stroke()
    for(px,py),v in(((155,235),(.62,.07,.16)),((355,160),(.7,.4,.03)),((325,325),(.07,.27,.7))):
        x.arc(px,py+7,44,0,7);x.set_source_rgba(0,0,0,.35);x.fill();x.arc(px,py,42,0,7);x.set_source_rgb(*v);x.fill_preserve();x.set_line_width(8);x.set_source_rgb(1,1,1);x.stroke()
        # estandarte
        x.set_source_rgb(1,1,1);x.set_line_width(7);x.move_to(px-13,py-24);x.line_to(px-13,py+25);x.stroke();x.move_to(px-13,py-24);x.line_to(px+24,py-11);x.line_to(px-13,py+4);x.fill()
    s.write_to_png(os.path.join(D,name))
ic(192,'icon-192.png',0);ic(512,'icon-512.png',0);ic(512,'icon-mask.png',1)
