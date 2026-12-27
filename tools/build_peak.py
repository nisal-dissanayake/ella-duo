"""Builds peak.glb from the real PEAK photos.
peak_front.png = cleaned front cut-out, peak_back.png = phone photo of the back (other brand marks are not in it).
Front and back are the photos; the depth, the side panels and the base are interpreted.
usage: python build_peak.py <image dir> <out dir>"""
import sys
from build_models import *

FR = np.asarray(Image.open(f"{SRC}/peak_front.png").convert("RGB")).astype(f32)
BK = np.asarray(Image.open(f"{SRC}/peak_back.png").convert("RGB")).astype(f32)
TOP, BOT, CX = 142, 960, 430; PX = 1/(BOT-TOP)   # front photo rows of the body; bag height = 1
HW = [(142,95),(150,122),(165,158),(180,185),(210,217),(240,238),(270,251),(300,260),(330,264),(360,268),(390,271),(450,273),(510,270),(545,268),(562,274),(580,290),(610,303),(660,315),(720,326),(780,329),(840,328),(870,325),(900,318),(925,304),(945,280),(960,235)]
ZF = [(0,-.03),(.03,.02),(.08,.06),(.15,.09),(.3,.125),(.5,.15),(.7,.175),(.85,.18),(.94,.165),(1,.12)]
ZB = [(0,-.10),(.03,-.135),(.1,-.15),(.5,-.155),(.88,-.155),(1,-.135)]
# back panel in the back photo: row, left edge, right edge (piping to piping)
BE = np.array([(52,335,765),(80,262,850),(120,197,905),(200,158,938),(300,143,958),(450,142,964),(600,160,972),(700,178,986),(800,203,1008),(900,208,1026),(1000,206,1034),(1150,203,1034),(1290,222,1030)], float)
BT, BB = 52, 1285
PW = [(0,.13),(.03,.21),(.08,.27),(.15,.30),(.3,.318),(1,.33)]  # half width of that panel on the model
def smax_interp(rows, x):
    """interp, softened so the outline has no corners"""
    return sum(ip(rows, x+d) for d in (-1.5, -.75, 0, .75, 1.5))/5
def zf(v): return sum(ip(ZF, np.clip(v+d, 0, 1)) for d in (-.03, -.015, 0, .015, .03))/5
def zb(v): return sum(ip(ZB, np.clip(v+d, 0, 1)) for d in (-.04, -.02, 0, .02, .04))/5
t_ = np.linspace(-np.pi*1.5, np.pi*.5, 8001); NN = 2.9
SX = np.sign(np.cos(t_))*np.abs(np.cos(t_))**(2/NN); SZ = -np.sign(np.sin(t_))*np.abs(np.sin(t_))**(2/NN)
SL = np.r_[0, np.cumsum(np.hypot(np.diff(SX)*.66, np.diff(SZ)*.33))]; SL /= SL[-1]

def body(u, tv):
    v = np.clip(tv/VB, 0, 1); cap = np.clip((tv-VB)/(1-VB), 0, 1); u = u % 1
    X, Z = np.interp(u, SL, SX), np.interp(u, SL, SZ); fr = TOP+v*(BOT-TOP)
    hw = smax_interp(HW, fr)*PX; F, B = zf(v), zb(v)
    x = X*hw; z = (F+B)/2+Z*(F-B)/2
    # the front pocket stands proud of the main zip
    d = rbox(CX+x/PX, fr, 172, 692, 172, 1100, 190, 30); z = z+ss(.3, .85, Z)*d*.02
    k = 1-cap; zc = (F+B)/2
    return (x*k, 1-v-.012*np.sin(cap*np.pi/2), zc+(z-zc)*k), v, cap, Z

def bpx(x, v):
    """model x, v -> back photo pixel (seen from behind, so x is flipped)"""
    y = BT+v*(BB-BT); l, r = np.interp(y, BE[:, 0], BE[:, 1]), np.interp(y, BE[:, 0], BE[:, 2])
    q = -x/ip(PW, v); return (l+r)/2+q*(r-l)/2, y+(q*-22*v)
K = BK.shape[1]/1241; back = lambda px, py: samp(BK, px*K, py*K)

def fix_back():
    """the folded top handle is a separate part on the model: cover it with the strap and panel below it"""
    global BK
    y, x = np.mgrid[0:BK.shape[0], 0:BK.shape[1]].astype(f32)/K; w = ss(515, 545, x)
    dx = -17*(1-w)+(13+10*(380-y)/300)*w; m = rbox(x, y, 366, 714, 58, 384, 10, 10)[..., None]
    BK = BK*(1-m)+samp(BK, (x+dx)*K, (y+300)*K)*m

def bake_peak(W, H):
    out = np.zeros((H, W, 3), np.uint8); u = (np.arange(W)+.5)/W
    for r0 in range(0, H, 96):
        tv = (np.arange(r0, min(H, r0+96))+.5)/H; U, T = np.meshgrid(u, tv); e = .0015
        (x, y, z), v, cap, Z = body(U, T)
        du = [b-a for a, b in zip(body(U-e, T)[0], body(U+e, T)[0])]
        dv = [b-a for a, b in zip(body(U, np.clip(T-.002, 0, VB-.002))[0], body(U, np.clip(T+.002, .004, VB))[0])]
        n = np.stack([dv[1]*du[2]-dv[2]*du[1], dv[2]*du[0]-dv[0]*du[2], dv[0]*du[1]-dv[1]*du[0]], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)+1e-9
        if (n[..., 2]*Z).mean() < 0: n = -n
        fr = TOP+v*(BOT-TOP); hw = smax_interp(HW, fr); q = np.clip(x/PX/hw, -1, 1)
        A = samp(FR, CX+q*(hw-9-12*(1-ss(.04, .12, v))), np.clip(fr, TOP+5, BOT-6))
        bx, by = bpx(x, v); Bk = back(bx, by)
        # side panels: the front fabric next to the edge, folded round the corner
        d = np.maximum(zf(v)-z, 0)/PX; d = np.where(d > 200, np.maximum(400-d, 0), d); k = 1-ss(480, 580, fr); sl = np.clip(fr+1.15*d*k, 250, 925); sr = np.clip(fr-.7*d*k, 250, 925)
        S = np.where((x < 0)[..., None], samp(FR, 186+d, sl), samp(FR, 676-d, sr))
        Fb = samp(FAB, U*4000 % 510, T*2600 % 510); f = np.maximum(1-ss(250, 330, fr), ss(870, 930, fr))[..., None]; S = S*(1-f)+Fb*f
        wf = np.maximum(n[..., 2], 0)**2.2; q2 = np.abs(x)/ip(PW, v); wb = np.maximum(-n[..., 2], 0)**2.2*(1-ss(.95, 1.0, q2)); ws = np.abs(n[..., 0])**2.5+.02+.8*ss(.93, 1, q2)*(n[..., 2] < 0)
        wf = wf+np.maximum(n[..., 1], 0)*ss(-.5, .1, Z)*(1-ss(.05, .16, v))*1.5
        t = wf+wb+ws; col = (A*wf[..., None]+Bk*wb[..., None]+S*ws[..., None])/t[..., None]
        m = np.maximum(np.maximum(ss(0, .1, cap), 1-ss(.004, .022, v)), ss(.965, 1, v)*.8)[..., None]; col = col*(1-m)+Fb*m
        out[r0:r0+len(tv)] = np.clip(col, 0, 255)
    return Image.fromarray(out)

def ziptex(s=256):
    y, x = np.mgrid[0:s, 0:s]/s; b = np.array([188, 180, 168.])[None, None]*(1+.05*np.sin(y*2*np.pi*32)*np.sin(x*2*np.pi*24))[..., None]
    teeth = (np.abs(x-.5) < .17)*(.82+.18*np.sign(np.sin(y*2*np.pi*20+np.pi*(x > .5)))); b = np.where((np.abs(x-.5) < .17)[..., None], b*teeth[..., None]*.92, b)
    return Image.fromarray(np.clip(np.where((np.abs(x-.5) < .02)[..., None], b*.45, b), 0, 255).astype(np.uint8))

def surf(sx, sz, v, off=0.):
    """point on the body skin at a given section angle"""
    i = np.argmin((SX-sx*np.abs(SX).max())**2*0+np.hypot(SX-np.sign(sx)*np.abs(np.interp(0, [0], [np.sqrt(0)])+(1-abs(sz)**NN)**(1/NN)), SZ-sz))
    (x, y, z), *_ = body(np.array(SL[i]), np.array(v*VB)); c = np.array([float(x), float(y), float(z)]); n = np.array([np.sign(sx)*(1-abs(sz)**2), 0, sz]); n /= np.linalg.norm(n); return c+n*off, n

def strip(path, nrm, w, th, n, uvy):
    """flat band that follows given points and outward directions"""
    p = smooth([(*a, 0) for a in path], n)[:, :3]; O = smooth([(*a, 0) for a in nrm], n)[:, :3] if len(nrm) == len(path) else None
    T = np.gradient(p, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); S_ = np.cross(T, O); S_ /= np.linalg.norm(S_, axis=1, keepdims=True); O = np.cross(S_, T)
    a = np.linspace(0, 2*np.pi, 25); ex = np.sign(np.cos(a))*np.abs(np.cos(a))**.25; ey = np.sign(np.sin(a))*np.abs(np.sin(a))**.6
    P = p[:, None]+S_[:, None]*(ex[None, :, None]*w/2)+O[:, None]*(ey[None, :, None]*th/2)
    V, N, U, F = grid_mesh(P, np.stack(np.broadcast_arrays(ex[None]*.5+.5, np.linspace(0, uvy, n)[:, None]), -1), True)
    if ((V-np.repeat(p, 25, 0))*N).sum() < 0: F = F[:, ::-1]; N = -N
    return V, N, U, F

def gathered(c, sg, n=420):
    """pleated fabric cuff around the pocket opening"""
    q = smooth([(*a, 0) for a in c], n)[:, :3]; T = np.gradient(q, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); up = np.array([0, 1., 0]); O = np.cross(T, up); O /= np.linalg.norm(O, axis=1, keepdims=True)
    O = O*np.sign((O[:, 0]*sg).sum()); k = np.linspace(0, 1, n); r = .5*np.sin(k*150+1.8*np.sin(k*23))+.3*np.sin(k*251); a = np.linspace(0, 2*np.pi, 21)
    P = q[:, None]+up*(np.sin(a)[None, :, None]*.021)+O[:, None]*((np.maximum(np.cos(a), -.3)*.011)[None, :]+(np.cos(a) > -.2)[None, :]*(.35+.65*np.abs(np.sin(a)))[None, :]*r[:, None]*.0032)[..., None]
    V, N, U, F = grid_mesh(P, np.stack(np.broadcast_arrays(a[None]/6.283*.25, k[:, None]*8), -1), True)
    if ((V-np.repeat(q, 21, 0))*N).sum() < 0: F = F[:, ::-1]; N = -N
    return V, N, U, F

# --- colours: bring the phone photo of the back to the tone of the cleaned front
fm = FR[400:700, 220:390].mean((0, 1)); y0, y1, x0, x1 = [int(a*K) for a in (700, 1150, 440, 600)]; BK = BK*(fm/BK[y0:y1, x0:x1].mean((0, 1)))
fix_back()
p = BK[y0:y0+250, x0+5:x0+5+int(150*K)]; p = p/np.asarray(Image.fromarray(np.clip(p, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(25)), f32)*fm
p = np.concatenate([p, p[::-1]], 0); FAB = np.concatenate([p, p[:, ::-1]], 1); FAB = np.asarray(Image.fromarray(np.clip(FAB, 0, 255).astype(np.uint8)).resize((512, 512)), f32)

def build_peak():
    W, H = 3072, 1536; alb = bake_peak(W, H); alb.resize((1536, 768)).save(f"{OUT}/peak_atlas.jpg"); nm, orm = maps(alb, False); g = GLB(); T = lambda im, q=86: dict(index=g.tex(im, q))
    skin = g.mat("body", pbrMetallicRoughness=dict(baseColorFactor=[.8, .8, .8, 1], baseColorTexture=T(alb, 88), metallicRoughnessTexture=T(orm, 80), metallicFactor=0), normalTexture=dict(index=g.tex(nm, 88), scale=1.))
    fab = g.mat("fabric", pbrMetallicRoughness=dict(baseColorFactor=[.8, .8, .8, 1], baseColorTexture=T(Image.fromarray(FAB.astype(np.uint8))), metallicFactor=0, roughnessFactor=.8))
    web = g.mat("webbing", pbrMetallicRoughness=dict(baseColorFactor=[.8, .8, .8, 1], baseColorTexture=T(weave(256, tuple(fm*.93), .84, .2)), metallicFactor=0, roughnessFactor=.88))
    zipm = g.mat("zip", pbrMetallicRoughness=dict(baseColorFactor=[.8, .8, .8, 1], baseColorTexture=T(ziptex()), metallicFactor=0, roughnessFactor=.7))
    rub = g.mat("rubber", pbrMetallicRoughness=dict(baseColorFactor=[.012, .012, .013, 1], metallicFactor=0, roughnessFactor=.42))
    pull = g.mat("puller", pbrMetallicRoughness=dict(baseColorFactor=[.42, .385, .335, 1], metallicFactor=0, roughnessFactor=.5))
    bim = Image.fromarray(np.clip(BK, 0, 255).astype(np.uint8)).resize((1024, 1024)); st = g.mat("strap", pbrMetallicRoughness=dict(baseColorFactor=[.8, .8, .8, 1], baseColorTexture=T(bim, 88), metallicFactor=0, roughnessFactor=.8))
    nu = 288; tv = np.unique(np.r_[VB*np.linspace(0, .06, 16), np.linspace(0, VB, 200), np.linspace(VB, 1, 9)]); U, TV = np.meshgrid(np.linspace(0, 1, nu+1), tv)
    (x, y, z), *_ = body(U, TV); zc = (z[0].max()+z[0].min())/2
    caps = [(x[0]*(1-k), y[0]+.012*np.sin(k*np.pi/2), zc+(z[0]-zc)*(1-k)) for k in (1, .8, .55, .3, .12)]
    x, y, z = [np.concatenate([np.stack([q[i] for q in caps]), a]) for i, a in enumerate((x, y, z))]; U, TV = [np.concatenate([np.repeat(a[:1], 5, 0), a]) for a in (U, TV)]
    V, N, uv, F = grid_mesh(np.stack([x, y, z], -1), np.stack([U, TV], -1), True)
    if (N[:, 0]*V[:, 0]).sum() < 0: F = F[:, ::-1]; N = -N
    N[:nu+1] = (0, 1, 0); N[-2*(nu+1):] = (0, -1, 0); g.add("body", (V, N, uv, F), skin)
    # top handle
    g.add("handle", ribbon([(-.075, .985, -.085, .052), (-.077, 1.06, -.088, .052), (-.066, 1.125, -.09, .05), (-.035, 1.163, -.09, .046), (0, 1.172, -.09, .044), (.035, 1.163, -.09, .046), (.066, 1.125, -.09, .05), (.077, 1.06, -.088, .052), (.075, .985, -.085, .052)], (0, 0, 1), .007, 64), web)
    # shoulder straps lie on the back, textured from the back photo
    def invx(px, v):
        l, r = np.interp(BT+v*(BB-BT), BE[:, 0], BE[:, 1]), np.interp(BT+v*(BB-BT), BE[:, 0], BE[:, 2]); return -(px-(l+r)/2)/((r-l)/2)*float(ip(PW, v))
    h, w = BK.shape[:2]
    def uvf(P):
        c = (P[..., 0].min(1)+P[..., 0].max(1))[:, None]/2
        px, py = bpx(c+(P[..., 0]-c)*.8, np.clip(1-P[..., 1], 0, 1)); return np.stack([px*K/w, py*K/h], -1)
    ROW = [(.012, 388, 140, 681, 126), (.12, 380, 142, 691, 122), (.32, 367, 142, 704, 122), (.6, 345, 144, 709, 114), (.8, 336, 146, 699, 116), (.93, 330, 142, 688, 120)]
    BOW = [(0, -.02), (.03, .002), (.1, .02), (.4, .034), (.7, .034), (.93, .026)]
    for i, sg in ((1, 1), (3, -1)):
        pts = [(invx(r[i], r[0]), 1-r[0], float(zb(r[0]))-float(ip(BOW, r[0])), r[i+1]*.66/800) for r in ROW]
        x0, y0, z0, w0 = pts[0]; pts[0] = (x0, y0-.03, z0+.022, w0*.9)  # tuck the end inside the shoulder
        V, N, uv, F, _ = ribbon(pts, (0, 0, -1), .026, 70, uvf); g.add("strap", (V, N, uv, F), st)
        a, b, c, _ = pts[-1]; lo = (a, b-.03, c+.002)
        g.add("tab", ribbon([(a, b+.015, c-.006, .068), (a, b-.055, c-.004, .068)], (0, 0, -1), .012, 10), web)
        # ladder-lock buckle: a frame with a middle bar
        fy, fz = b-.075, c-.006
        for yy in (.022, -.004, -.03): g.add("buckle", ribbon([(a-.041, fy+yy, fz, .013), (a, fy+yy, fz-.002, .013), (a+.041, fy+yy, fz, .013)], (0, 0, -1), .013, 8), rub)
        for xx in (-.041, .041): g.add("buckle", ribbon([(a+xx, fy+.028, fz, .012), (a+xx, fy-.036, fz, .012)], (0, 0, -1), .014, 8), rub)
        # webbing from the buckle up to the lower corner of the bag
        g.add("webbing", ribbon([(a, fy+.02, fz-.008, .05), (a, fy-.03, fz-.008, .05), (a+sg*.05, fy-.055, fz-.012, .05), (a+sg*.15, fy-.025, fz-.02, .05), (sg*.33, .07, -.17, .05), (sg*.365, .15, -.12, .05), (sg*.355, .19, -.08, .05)], (sg*.35, -.35, -1), .006, 70, it=5), web)
    for sg in (1, -1):
        # main zip runs down the side to the pocket
        pn = [surf(sg, sz, v, .001) for v, sz in ((.085, .9), (.13, .78), (.2, .62), (.28, .45), (.36, .3), (.44, .2), (.53, .14))]; pn[0] = (pn[0][0]-pn[0][1]*.03, pn[0][1])
        g.add("zip", strip([a for a, _ in pn], [b for _, b in pn], .044, .006, 70, 6), zipm)
        # gathered pocket hem with elastic cord
        pn = [surf(sg, sz, .547+.012*np.sin(k*1.7), .004)[0] for k, sz in enumerate(np.linspace(.72, -.86, 22))]
        hem = smooth([(*a, 0) for a in pn], 200)[:, :3]; k = np.arange(200)
        V, N, uv, F = gathered(hem, sg); uv[:, 1] *= .35; g.add("hem", (V, N, uv, F), fab)
        a = surf(sg, .15, .54, .018)[0]
        g.add("cordlock", round_tube([(a[0], a[1]+.026, a[2], .012), (a[0]+sg*.002, a[1]+.018, a[2], .026), (a[0]+sg*.004, a[1], a[2], .031), (a[0]+sg*.002, a[1]-.018, a[2], .026), (a[0], a[1]-.026, a[2], .012)], 24, 17), rub)
        s = sg; X, Y, Zz = a[0], a[1], a[2]
        g.add("cord", round_tube([(X, Y+.008, Zz, .0085), (X+s*.05, Y+.014, Zz+.004, .0085), (X+s*.105, Y-.03, Zz+.012, .0085), (X+s*.15, Y-.1, Zz+.018, .0085), (X+s*.168, Y-.17, Zz+.018, .0085), (X+s*.155, Y-.215, Zz+.016, .0085), (X+s*.13, Y-.21, Zz+.012, .0085), (X+s*.105, Y-.14, Zz+.006, .0085), (X+s*.06, Y-.055, Zz, .0085), (X, Y-.008, Zz, .0085)], 90, 9), rub)
    # two pullers of the main zip, both on the wearer's left
    for v, sz in ((.2, .62), (.27, .47)):
        a, n = surf(1, sz, v, .014); g.add("puller", ribbon([(*a, .02), (a[0]+.012, a[1]-.03, a[2], .026), (a[0]+.02, a[1]-.072, a[2], .024)], n, .012, 14), pull)
        b = np.array([a[0]+.02, a[1]-.07, a[2]]); g.add("pullcord", round_tube([(*b, .007), (b[0]+.018, b[1]-.04, b[2]+.004, .007), (b[0]+.03, b[1]-.085, b[2]+.006, .007)], 20, 9), pull)
    g.save(f"{OUT}/peak.glb")
if __name__ == "__main__": build_peak()
