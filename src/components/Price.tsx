import { BASE, BOTH, BRAND, DUO_PRICE, PRODUCTS, rs } from "@/data/products";
/** cut-outs, so the card colour does not tint the bag */
const cut = (id: string) => `${BASE}/images/studio/${id}-cut.webp`;
export function Price() {
  const { arch, peak } = PRODUCTS, save = arch.price + peak.price - DUO_PRICE;
  return (
    <section id="price" className="solid price" aria-labelledby="price-h">
      <div className="wrap"><h2 id="price-h">One bag, or both.</h2>
        <div className="prices">
          {[arch, peak].map((p) => <article key={p.id} className={`pcard ${p.id}`}><div className="pics"><img src={cut(p.id)} alt={`${p.name} front view`} loading="lazy" /></div><h3>{p.name}</h3><b>{rs(p.price)}</b><p>{p.line}</p></article>)}
          <article className="pcard duo"><div className="pics"><img src={cut("arch")} alt="ARCH front view" loading="lazy" /><img src={cut("peak")} alt="PEAK front view" loading="lazy" /></div><h3>{BRAND.duo}</h3><b>{rs(DUO_PRICE)}</b><p>Both bags. You save {rs(save)}.</p></article>
        </div>
        <div className="both"><h3>Shared by both bags</h3>
          <ul className="both-row">{BOTH.map((x) => <li key={x.name}><b>{x.name}{x.mock && <em>Concept mock-up</em>}</b>{x.line}</li>)}</ul>
          <p className="note">Concept mock-ups are display pieces for now. They are not working products yet.</p></div>
      </div>
    </section>
  );
}
