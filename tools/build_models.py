"""Builds arch.glb / peak.glb from the packshots (front, back, side).
Body = lofted superellipse whose outline is measured from the photos; the photos are
baked onto it by surface direction. Straps, handles and pullers are separate geometry.
usage: python build_models.py <image dir> <out dir> [arch|peak]"""
import os, sys, io, json, struct
os.environ["OPENBLAS_NUM_THREADS"] = "1"
import numpy as np
from PIL import Image, ImageFilter

SRC, OUT = sys.argv[1:3]
WHICH = sys.argv[3:] or ["arch", "peak"]
f32 = np.float32
def ip(rows, x): r = np.array(rows, float); return np.interp(x, r[:, 0], r[:, 1])
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def load(n, s=2048): return np.asarray(Image.open(f"{SRC}/{n}.png").convert("RGB").resize((s, s), Image.LANCZOS))

def rbox(x, y, x0, x1, y0, y1, r, e):
    """soft mask of a rounded rectangle, 1 inside, fading over e"""
    cx, cy, hx, hy = (x0+x1)/2, (y0+y1)/2, (x1-x0)/2-r, (y1-y0)/2-r
    qx, qy = np.abs(x-cx)-hx, np.abs(y-cy)-hy
    d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
    return 1 - ss(-e, 0, d)

CFG = {
 "arch": dict(
  # image scale (px of the measurement space), top row, bottom row, centre column
  front=dict(img="front", s=1024, top=170, bot=952, c=511, hw=[(165,318),(200,322),(275,324),(294,320),(306,297),(360,293),(520,297),(536,306),(800,302),(880,294),(920,278),(957,250)]),
  back=dict(img="back0", s=1024, top=104, bot=932, c=507, hw=[(100,325),(124,331),(164,325),(204,306),(244,299),(363,300),(403,304),(443,297),(500,295),(526,309),(680,304),(763,298),(803,292),(843,285),(883,272),(935,250)]),
  side=dict(img="side", s=1024, top=97, bot=938),
  F=[(93,500),(108,458),(130,420),(165,378),(205,342),(235,341),(258,354),(275,362),(345,350),(485,338),(860,328),(915,320),(938,330)],
  B=[(93,528),(100,565),(130,606),(210,622),(290,614),(340,632),(500,640),(880,640),(920,628),(938,610)],
  smax=[(290,606),(330,632),(945,632)],
  f2s=[(0,0),(.167,.195),(.26,.29),(.443,.46),(.47,.51),(.93,.905),(1,1)], f2b=[(0,0),(.466,.513),(1,1)],
  asp=.775, n=5.5, leather=(94,80,70)),
 "peak": dict(
  front=dict(img="peak_front", s=700, top=101, bot=656, c=354, hw=[(98,62),(104,95),(112,118),(125,138),(140,150),(165,160),(200,170),(235,176),(300,180),(400,184),(425,187),(440,192),(500,195),(540,193),(580,185),(620,166),(645,154),(660,140)]),
  back=dict(img="pback", s=600, top=56, bot=528, c=300, hw=[(55,68),(65,104),(80,124),(100,136),(130,141),(200,146),(330,157),(345,172),(400,174),(450,171),(500,158),(530,140)]),
  side=dict(img="pside", s=600, top=74, bot=562),
  F=[(66,300),(72,262),(80,242),(100,203),(120,189),(160,190),(200,187),(300,183),(400,180),(450,183),(500,198),(530,222),(555,246),(566,262)],
  B=[(66,322),(72,350),(80,360),(100,372),(120,383),(160,392),(200,397),(300,411),(400,417),(450,417),(500,414),(530,403),(555,378),(566,365)],
  smax=[(60,360),(100,370),(160,388),(300,406),(500,410),(566,362)],
  f2s=[(0,0),(.59,.58),(1,1)], f2b=[(0,0),(.59,.60),(1,1)],
  asp=.70, n=3.4, leather=(176,118,110)),
}
VB = .95  # part of the texture height used by the body; the rest is the base

class Bag:
    def __init__(s, name):
        s.name, c = name, CFG[name]; s.c = c
        s.H = c["side"]["bot"] - c["side"]["top"]          # side px per bag height
        mw = max(h for _, h in c["front"]["hw"]); s.kx = c["asp"]/2/mw if name == "peak" else c["asp"]/2/306
        # perimeter table, evenly spaced by arc length, starts at the back centre
        t = np.linspace(-np.pi*1.5, np.pi*.5, 8001); n = c["n"]
        x = np.sign(np.cos(t))*np.abs(np.cos(t))**(2/n); z = np.sign(np.sin(t))*np.abs(np.sin(t))**(2/n)
        z = -z
        L = np.r_[0, np.cumsum(np.hypot(np.diff(x)*c["asp"], np.diff(z)*.38))]; L /= L[-1]
        s.L, s.sx, s.sz = L, x, z
    def rows(s, v):
        c = s.c; fr = c["front"]["top"] + v*(c["front"]["bot"]-c["front"]["top"])
        sv = ip(c["f2s"], v); sr = c["side"]["top"] + sv*s.H
        bv = ip(c["f2b"], v); br = c["back"]["top"] + bv*(c["back"]["bot"]-c["back"]["top"])
        return fr, sr, br
    def zpx(s, p): return ((s.c["F"][len(s.c["F"])//2][1]+s.c["B"][len(s.c["B"])//2][1])/2 - p)/s.H
    def pos(s, u, v, cap=0.):
        """u,v,cap arrays -> world x,y,z (bag height = 1, y up, +z = front)"""
        fr, sr, _ = s.rows(v); u = u % 1
        X, Z = np.interp(u, s.L, s.sx), np.interp(u, s.L, s.sz)
        hw = ip(s.c["front"]["hw"], fr)*s.kx
        F, B = s.zpx(ip(s.c["F"], sr)), s.zpx(ip(s.c["B"], sr))
        x = X*hw; z = (F+B)/2 + Z*(F-B)/2; fx = s.c["front"]["c"] + x/s.kx
        front = ss(.55, .95, Z)
        if s.name == "arch":
            a, b = fx*.78125, fr*.78125
            z = z + front*(rbox(a, b, 211, 589, 290, 402, 8, 16)*34 + rbox(a, b, 218, 580, 402, 706, 46, 26)*58)/s.H
            z = z - ss(.6, .97, -Z)*rbox(fx, sr, 285, 735, 330, 840, 40, 30)*8/s.H
        else:
            z = z + front*rbox(fx, fr, 242, 466, 188, 612, 100, 34)*12/s.H
            z = z - ss(.6, .97, -Z)*rbox(fx, fr, 235, 473, 150, 610, 40, 30)*9/s.H
        y = 1 - v
        k = 1 - cap; zc = (F+B)/2
        return x*k, y - .012*np.sin(cap*np.pi/2), zc + (z-zc)*k
    def P(s, u, tv):
        v = np.clip(tv/VB, 0, 1); cap = np.clip((tv-VB)/(1-VB), 0, 1)
        return s.pos(u, v, cap), v, cap

def samp(img, x, y):
    h, w = img.shape[:2]; x = np.clip(x, 0, w-1.01); y = np.clip(y, 0, h-1.01)
    i, j = x.astype(int), y.astype(int); a, b = (x-i)[..., None], (y-j)[..., None]
    return (img[j, i]*(1-a)+img[j, i+1]*a)*(1-b)+(img[j+1, i]*(1-a)+img[j+1, i+1]*a)*b

def bake(bag, W, H):
    c = bag.c; im = {k: load(c[k]["img"]) for k in ("front", "back", "side")}
    out = np.zeros((H, W, 3), np.uint8); rng = np.random.default_rng(3)
    u = (np.arange(W)+.5)/W
    for r0 in range(0, H, 96):
        tv = (np.arange(r0, min(H, r0+96))+.5)/H; U, T = np.meshgrid(u, tv)
        (x, y, z), v, cap = bag.P(U, T); e = .0015
        du = [b-a for a, b in zip(bag.P(U-e, T)[0], bag.P(U+e, T)[0])]
        T0, T1 = np.clip(T-.002, 0, VB-.002), np.clip(T+.002, .004, VB)
        dv = [b-a for a, b in zip(bag.P(U, T0)[0], bag.P(U, T1)[0])]
        n = np.stack([dv[1]*du[2]-dv[2]*du[1], dv[2]*du[0]-dv[0]*du[2], dv[0]*du[1]-dv[1]*du[0]], -1)
        n /= np.linalg.norm(n, axis=-1, keepdims=True)+1e-9
        SX, SZ = np.interp(U, bag.L, bag.sx), np.interp(U, bag.L, bag.sz)
        if (n[..., 2]*SZ).mean() < 0: n = -n
        fr, sr, br = bag.rows(v)
        hw = ip(c["front"]["hw"], fr); q = np.clip(x/bag.kx/hw, -1, 1)
        kf, kb, ks = 2048/c["front"]["s"], 2048/c["back"]["s"], 2048/c["side"]["s"]
        A = samp(im["front"], (c["front"]["c"]+q*(hw-5))*kf, fr*kf)
        Bk = samp(im["back"], (c["back"]["c"]-q*(ip(c["back"]["hw"], br)-6))*kb, br*kb)
        zp = (c["F"][len(c["F"])//2][1]+c["B"][len(c["B"])//2][1])/2 - z*bag.H
        zp = np.clip(zp, np.interp(sr, *np.array(c["F"], float).T)*0 + zp.min(), ip(c["smax"], sr))
        zp = np.maximum(zp, np.where(np.abs(SX) > .97, ip(c["F"], sr)+7, zp))
        S = samp(im["side"], zp*ks, sr*ks)
        wf = np.maximum(n[..., 2], 0)**3; wb = np.maximum(-n[..., 2], 0)**3; ws = np.abs(n[..., 0])**3*1.1
        if bag.name == "arch": ws = ws*(ss(.99, 1, np.abs(SX))*.7+.3)
        wf = wf+1e-4*(SZ > 0); wb = wb+1e-4*(SZ <= 0); t = wf+wb+ws
        col = (A*wf[..., None]+Bk*wb[..., None]+S*ws[..., None])/t[..., None]
        base = np.array(c["leather"])*(1+rng.normal(0, .012, T.shape))[..., None]
        m = ss(0, .25, cap)[..., None]; col = col*(1-m)+base*m
        # leftover studio white at an outline -> body colour
        if bag.name == "arch":
            w = ss(150, 195, col.min(-1))[..., None]; col = col*(1-w)+base*w
            col = col*.9
        else:
            w = (1-ss(.045, .085, v))[..., None]; col = col*(1-w)+np.array([222, 216, 204])*w
        out[r0:r0+len(tv)] = np.clip(col, 0, 255)
    return Image.fromarray(out)

def maps(alb, leather):
    g = alb.convert("L"); W, H = g.size
    a = np.asarray(g.filter(ImageFilter.GaussianBlur(1.2)), f32)-np.asarray(g.filter(ImageFilter.GaussianBlur(14)), f32)
    h = np.clip(a, -40, 40)*.05
    rng = np.random.default_rng(1); no = Image.fromarray((rng.random((H, W))*255).astype(np.uint8))
    gr = np.asarray(no.filter(ImageFilter.GaussianBlur(1.7)), f32)-np.asarray(no.filter(ImageFilter.GaussianBlur(5)), f32)
    h += gr*(.017 if leather else .010)
    dx = np.roll(h, 1, 1)-np.roll(h, -1, 1); dy = np.roll(h, -1, 0)-np.roll(h, 1, 0)
    l = 1/np.sqrt(dx*dx*.25+dy*dy*.25+1)
    N = np.stack([(dx*.5*l*.5+.5)*255, (dy*.5*l*.5+.5)*255, (l*.5+.5)*255], -1).astype(np.uint8)
    N[int(H*.96):] = (127, 127, 255)
    del dx, dy, h, a
    L = np.asarray(g.filter(ImageFilter.GaussianBlur(2)), f32)
    ro = (.9-.36*ss(38, 75, L)) if leather else (.92-.2*ss(90, 200, L))
    R = np.stack([np.full_like(L, 255), ro*255, np.zeros_like(L)], -1).astype(np.uint8)
    return Image.fromarray(N), Image.fromarray(R).resize((W//2, H//2))

def grid_mesh(P, uv, close=False):
    """P: rows x cols x 3"""
    r, c = P.shape[:2]; i = np.arange(r*c).reshape(r, c)
    a, b, d, e = i[:-1, :-1], i[:-1, 1:], i[1:, :-1], i[1:, 1:]
    F = np.concatenate([np.stack([a, d, b], -1).reshape(-1, 3), np.stack([b, d, e], -1).reshape(-1, 3)])
    V = P.reshape(-1, 3); fn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])
    N = np.zeros_like(V)
    for k in range(3): np.add.at(N, F[:, k], fn)
    N = N.reshape(r, c, 3)
    if close: s = N[:, 0]+N[:, -1]; N[:, 0] = N[:, -1] = s
    N = N.reshape(-1, 3); N /= np.linalg.norm(N, axis=1, keepdims=True)+1e-12
    return V.astype(f32), N.astype(f32), uv.reshape(-1, 2).astype(f32), F.astype(np.uint32)

def smooth(pts, n, it=1):
    p = np.array(pts, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p[:, :3], axis=0), axis=1))]
    t = np.linspace(0, d[-1], n); q = np.stack([np.interp(t, d, p[:, k]) for k in range(p.shape[1])], 1)
    for _ in range(max(2, n//len(p)*it)): q[1:-1] = (q[:-2]+2*q[1:-1]+q[2:])/4
    return q

def ribbon(path, up, thick, n=60, uvf=None, bow=0., it=1):
    """path rows: x,y,z,width ; up = approx outward direction. Closed rounded-rect section."""
    q = smooth(path, n, it); c, w = q[:, :3], q[:, 3]; T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    O = np.broadcast_to(np.array(up, float), c.shape); S = np.cross(T, O); S /= np.linalg.norm(S, axis=1, keepdims=True)
    O = np.cross(S, T); a = np.linspace(0, 2*np.pi, 25)
    ex = np.sign(np.cos(a))*np.abs(np.cos(a))**.25; ey = np.sign(np.sin(a))*np.abs(np.sin(a))**.6
    P = c[:, None]+S[:, None]*(ex[None, :, None]*w[:, None, None]/2)+O[:, None]*((ey*thick/2+bow*(1-ex**2))[None, :, None])
    if uvf is None: uv = np.stack(np.broadcast_arrays(ex[None]*.5+.5, np.linspace(0, 1, n)[:, None]*8), -1)
    else: uv = uvf(P)
    out = np.dot(np.cross(P[1, 6]-P[0, 6], P[0, 7]-P[0, 6]), O[0])
    if out < 0: P, uv = P[:, ::-1], uv[:, ::-1]
    # flip so faces point outwards for grid_mesh's winding
    V, N, U, F = grid_mesh(P, uv, True); mid = np.repeat(c, 25, 0)
    if ((V-mid)*N).sum() < 0: F = F[:, ::-1]; N = -N
    return V, N, U, F, (ey, P)

def tube(path, r, n=48, closed=False):
    p = [(*a, r*2) for a in path]; return round_tube(p, n)
def round_tube(path, n=48, m=13):
    q = smooth(path, n); c, w = q[:, :3], q[:, 3]/2; T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    O = np.broadcast_to([0.03, .05, 1.], c.shape); S = np.cross(T, O); S /= np.linalg.norm(S, axis=1, keepdims=True); O = np.cross(S, T)
    a = np.linspace(0, 2*np.pi, m)
    P = c[:, None]+S[:, None]*(np.cos(a)[None, :, None]*w[:, None, None])+O[:, None]*(np.sin(a)[None, :, None]*w[:, None, None])
    V, N, U, F = grid_mesh(P, np.stack(np.broadcast_arrays((a/6.283)[None], np.linspace(0, 6, n)[:, None]), -1), True)
    if ((V-np.repeat(c, m, 0))*N).sum() < 0: F = F[:, ::-1]; N = -N
    return V, N, U, F

def stadium(cx, cy, cz, hw, hh, r, axis="z", n=40):
    a = np.linspace(0, 2*np.pi, n); dx = np.cos(a)*hw; dy = np.sin(a)*hw+np.sign(np.sin(a))*(hh-hw)
    return [(cx+i, cy+j, cz) for i, j in zip(dx, dy)]

class GLB:
    def __init__(s): s.b = bytearray(); s.j = dict(asset=dict(version="2.0", generator="ella-duo"), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], materials=[], textures=[], images=[], samplers=[dict(wrapS=10497, wrapT=10497, minFilter=9987, magFilter=9729)])
    def view(s, raw, target=None):
        while len(s.b) % 4: s.b += b"\0"
        d = dict(buffer=0, byteOffset=len(s.b), byteLength=len(raw)); s.b += raw
        if target: d["target"] = target
        s.j["bufferViews"].append(d); return len(s.j["bufferViews"])-1
    def acc(s, a, t, ct, tg, mm=False):
        d = dict(bufferView=s.view(a.tobytes(), tg), componentType=ct, count=len(a) if t != "SCALAR" else a.size, type=t)
        if mm: d["min"], d["max"] = a.min(0).tolist(), a.max(0).tolist()
        s.j["accessors"].append(d); return len(s.j["accessors"])-1
    def tex(s, im, q):
        o = io.BytesIO(); im.save(o, "WEBP", quality=q, method=4); v = s.view(o.getvalue())
        s.j["images"].append(dict(bufferView=v, mimeType="image/webp")); i = len(s.j["images"])-1
        s.j["textures"].append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=i)))); return len(s.j["textures"])-1
    def mat(s, name, **k): s.j["materials"].append(dict(name=name, **k)); return len(s.j["materials"])-1
    def add(s, name, m, mat):
        V, N, U, F = m[:4]; idx = F.reshape(-1).astype(np.uint32)
        p = dict(attributes=dict(POSITION=s.acc(V, "VEC3", 5126, 34962, True), NORMAL=s.acc(N, "VEC3", 5126, 34962), TEXCOORD_0=s.acc(U, "VEC2", 5126, 34962)), indices=s.acc(idx, "SCALAR", 5125, 34963), material=mat)
        s.j["meshes"].append(dict(name=name, primitives=[p])); s.j["nodes"].append(dict(name=name, mesh=len(s.j["meshes"])-1)); s.j["scenes"][0]["nodes"].append(len(s.j["nodes"])-1)
    def save(s, path):
        s.j["extensionsUsed"] = s.j["extensionsRequired"] = ["EXT_texture_webp"]; s.j["buffers"] = [dict(byteLength=len(s.b))]
        while len(s.b) % 4: s.b += b"\0"
        s.j["buffers"][0]["byteLength"] = len(s.b); js = json.dumps(s.j).encode(); js += b" "*(-len(js) % 4)
        with open(path, "wb") as f: f.write(struct.pack("<III", 0x46546C67, 2, 28+len(js)+len(s.b))+struct.pack("<II", len(js), 0x4E4F534A)+js+struct.pack("<II", len(s.b), 0x004E4942)+bytes(s.b))
        print(path, round(os.path.getsize(path)/1e6, 2), "MB", sum(len(m["primitives"]) for m in s.j["meshes"]), "parts")

def weave(s=256, base=(26, 26, 27), a=.75, b=.6):
    y, x = np.mgrid[0:s, 0:s]; k = .5+.5*np.sin(y*2*np.pi*16/s)*(.7+.3*np.sin(x*2*np.pi*32/s))
    return Image.fromarray(np.clip(np.array(base)*(a+b*k[..., None]), 0, 255).astype(np.uint8))

def build(name):
    bag = Bag(name); c = bag.c; W, H = 3072, 1536
    alb = bake(bag, W, H); alb.resize((1536, 768)).save(f"{SRC}/{name}_atlas.jpg")
    nm, orm = maps(alb, name == "arch"); g = GLB()
    body = g.mat("body", pbrMetallicRoughness=dict(baseColorTexture=dict(index=g.tex(alb, 86)), metallicRoughnessTexture=dict(index=g.tex(orm, 80)), metallicFactor=0), normalTexture=dict(index=g.tex(nm, 88), scale=.9))
    web = g.mat("webbing", pbrMetallicRoughness=dict(baseColorTexture=dict(index=g.tex(weave(), 85)), metallicFactor=0, roughnessFactor=.85))
    rub = g.mat("rubber", pbrMetallicRoughness=dict(baseColorFactor=[.012, .012, .013, 1], metallicFactor=0, roughnessFactor=.45))
    met = g.mat("metal", pbrMetallicRoughness=dict(baseColorFactor=[.33, .33, .35, 1], metallicFactor=1, roughnessFactor=.28))
    nu, nv = 288, 200
    tv = np.unique(np.r_[np.linspace(0, VB, nv), VB*np.linspace(.13, .19, 14), np.linspace(VB, 1, 9)]); U, T = np.meshgrid(np.linspace(0, 1, nu+1), tv)
    (x, y, z), _, _ = bag.P(U, T)
    zc = (z[0].max()+z[0].min())/2; m = z[0].max()-z[0].min(); x0 = x[0]
    caps = [(x0*(1-.02*k) if name == 'arch' else x0*(1-k), y[0]+(m*.12 if name == 'arch' else .012)*np.sin(k*np.pi/2), zc+(z[0]-zc)*(1-k)) for k in (1, .8, .55, .3, .12)]
    x, y, z = [np.concatenate([np.stack([q[i] for q in caps]), a]) for i, a in enumerate((x, y, z))]; U, T = [np.concatenate([np.repeat(a[:1], 5, 0), a]) for a in (U, T)]
    V, N, uv, F = grid_mesh(np.stack([x, y, z], -1), np.stack([U, T], -1), True)
    if (N[:, 0]*V[:, 0]).sum() < 0: F = F[:, ::-1]; N = -N
    N[:nu+1] = (0, 1, 0); N[-2*(nu+1):] = (0, -1, 0)
    print(name, "body tris", len(F), "x", V[:, 0].min(), V[:, 0].max(), "z", V[:, 2].min(), V[:, 2].max())
    g.add("body", (V, N, uv, F), body)
    kx = bag.kx; zp = bag.zpx
    if name == "arch":
        k8 = 1.28; fy = lambda b: 1-(b*k8-c["front"]["top"])/(c["front"]["bot"]-c["front"]["top"]); fx = lambda a: (a*k8-c["front"]["c"])*kx
        def zf(b):
            sr = bag.rows(np.array(1-fy(b)))[1]; return zp(float(ip(c["F"], sr)))
        for s in (1, -1):
            X = lambda a: s*fx(397+(397-a)) if s > 0 else fx(a)
            pts = [(X(268), fy(287), zf(287)+.004, 53*k8*kx), (X(268), fy(262), zf(262)+.02, 53*k8*kx), (X(271), fy(235), zf(225)+.012, 53*k8*kx), (X(277), fy(205), zf(205)+.008, 52*k8*kx), (X(288), fy(175), zf(175)+.012, 50*k8*kx), (X(302), fy(148), zf(150)+.01, 46*k8*kx), (X(318), fy(122), zf(140)+.0, 36*k8*kx), (X(333), fy(100), zf(138), 20*k8*kx)]
            g.add(f"handle_web_{s}", ribbon(pts, (0, .35, 1), .007, 50), web)
        zt = zf(138); arc = [(fx(322), fy(114), zt, .022), (fx(338), fy(95), zt, .024), (fx(365), fy(80), zt, .024), (fx(397), fy(75), zt, .024), (fx(429), fy(80), zt, .024), (fx(456), fy(95), zt, .024), (fx(472), fy(114), zt, .022)]
        g.add("handle", round_tube(arc, 40), rub)
        wrap = [(fx(397)-.026, fy(75), zt, .046), (fx(397)+.026, fy(75), zt, .046)]
        g.add("handle_wrap", ribbon([(fx(380), fy(75), zt, .044), (fx(397), fy(74), zt, .046), (fx(414), fy(75), zt, .044)], (0, 0, 1), .036, 12), rub)
        # shoulder straps, textured from the real back view
        bim = load("back", 1024).astype(f32); w = ss(185, 215, bim.min(-1))[..., None]; bim = Image.fromarray((bim*(1-w)+np.array(c["leather"])*w).astype(np.uint8))
        st = g.mat("strap", pbrMetallicRoughness=dict(baseColorTexture=dict(index=g.tex(bim, 86)), metallicFactor=0, roughnessFactor=.58))
        bt, bb = 104, 932; by = lambda p: 1-float(np.interp((p*k8-bt)/(bb-bt), [0, .513, 1], [0, .466, 1])); bx = lambda a: -(a*k8-c["back"]["c"])*kx
        inv = lambda Y: (bt+np.interp(1-Y, [0, .466, 1], [0, .513, 1])*(bb-bt))/1024
        uvf = lambda P: np.stack([(c["back"]["c"]-P[..., 0]/kx)/1024, inv(P[..., 1])], -1)
        zb = [(165, 626), (185, 642), (230, 668), (285, 690), (400, 706), (500, 716), (600, 712), (690, 694), (712, 688)]
        L = [(165, 305, 112), (230, 302, 108), (285, 296, 98), (400, 299, 90), (500, 276, 96), (600, 243, 90), (690, 226, 70), (712, 222, 50)]
        R = [(165, 488, 112), (230, 490, 106), (285, 495, 96), (400, 491, 88), (500, 508, 98), (600, 547, 104), (690, 567, 66), (712, 572, 48)]
        for nme, S in (("L", L), ("R", R)):
            pts = [(bx(a), by(p), zp(ip(zb, p)), (wd-6)*k8*kx) for p, a, wd in S]
            V, N, uv, F, (ey, P) = ribbon(pts, (0, 0, -1), .022, 70, uvf, .0); g.add("strap_"+nme, (V, N, uv, F), st)
            # breathable lining on the body side
            pin = [(a, b, z_+.0085, w_-.012) for a, b, z_, w_ in pts]; g.add("lining_"+nme, ribbon(pin, (0, 0, 1), .008, 60), web)
            e = pts[-1]; sg = np.sign(e[0]); g.add("buckle_"+nme, ribbon([(e[0], e[1]+.02, e[2], .05), (e[0]+sg*.004, e[1]-.03, e[2]+.004, .05)], (0, 0, -1), .022, 8), rub)
            lp = [(e[0], e[1]-.02, e[2]+.004, .032), (e[0]+sg*.05, e[1]-.035, e[2]+.02, .032), (sg*.37, e[1], e[2]+.06, .032), (sg*.385, e[1]+.05, zp(655), .032), (sg*.355, e[1]+.09, zp(618), .032)]
            g.add("adjuster_"+nme, ribbon(lp, (sg*.6, -.3, -1), .005, 44, it=6), web)
        # pullers
        def puller(cx, cy, cz, L=.062):
            g.add("puller", round_tube([(*p, .0058) for p in stadium(cx, cy, cz, .0095, L/2, 0)], 44, 9), met)
            g.add("puller_head", ribbon([(cx, cy+L/2+.018, cz-.004, .017), (cx, cy+L/2-.006, cz, .012)], (0, 0, 1), .009, 8), met)
        pz = lambda b: zp(float(ip(c["F"], bag.rows(np.array(1-fy(b)))[1]))-58)
        puller(fx(279), fy(684), pz(684)+.012)
    else:
        k = 1; fy = lambda b: 1-(b-c["front"]["top"])/(c["front"]["bot"]-c["front"]["top"])
        pink = g.mat("pink", pbrMetallicRoughness=dict(baseColorTexture=dict(index=g.tex(weave(256, (222, 166, 155), .92, .14), 85)), metallicFactor=0, roughnessFactor=.8))
        for sg in (-1, 1):
            zs = [(sg*.105, 1.0, 352, .13), (sg*.125, 1.055, 372, .135), (sg*.14, 1.06, 400, .135), (sg*.145, 1.0, 432, .135), (sg*.145, .85, 455, .135), (sg*.15, .65, 468, .13), (sg*.175, .45, 470, .12), (sg*.21, .3, 460, .09), (sg*.22, .26, 455, .06)]
            pts = [(a, b, zp(p), w) for a, b, p, w in zs]
            # frame needs an outward direction that turns over the top
            q = smooth(pts, 90); T = np.gradient(q[:, :3], axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
            S = np.broadcast_to([1., 0, 0], T.shape); O = np.cross(S, T); O /= np.linalg.norm(O, axis=1, keepdims=True)
            if O[60, 2] > 0: O = -O
            S = np.cross(T, O); a = np.linspace(0, 2*np.pi, 25); ex = np.sign(np.cos(a))*np.abs(np.cos(a))**.25; ey = np.sign(np.sin(a))*np.abs(np.sin(a))**.6
            for nm_, off, th, wd, mt in (("strap", 0, .02, 1, pink), ("lining", -.012, .01, .92, web)):
                P = q[:, None, :3]+S[:, None]*(ex[None, :, None]*q[:, 3][:, None, None]/2*wd)+O[:, None]*((ey*th/2+off)[None, :, None])
                V, N, uv, F = grid_mesh(P, np.stack(np.broadcast_arrays(ex[None]*2, np.linspace(0, 20, 90)[:, None]), -1), True)
                if ((V-np.repeat(q[:, :3]+O*off, 25, 0))*N).sum() < 0: F = F[:, ::-1]; N = -N
                g.add(f"{nm_}_{sg}", (V, N, uv, F), mt)
            e = pts[-1]; g.add("buckle", ribbon([(e[0], e[1]+.015, e[2], .05), (e[0], e[1]-.03, e[2], .05)], (0, 0, -1), .02, 8), rub)
            g.add("adjuster", ribbon([(e[0], e[1]-.02, e[2], .03), (sg*.27, .17, zp(445), .03), (sg*.3, .12, zp(415), .03), (sg*.29, .1, zp(385), .03)], (sg*.5, -.3, -1), .005, 40, it=6), pink)
        g.add("grab", ribbon([(-.085, .985, zp(345), .03), (-.075, 1.03, zp(348), .032), (-.03, 1.058, zp(350), .034), (.03, 1.058, zp(350), .034), (.075, 1.03, zp(348), .032), (.085, .985, zp(345), .03)], (0, 0, 1), .012, 40), pink)
    g.save(f"{OUT}/{name}.glb")

for n in WHICH: build(n)
