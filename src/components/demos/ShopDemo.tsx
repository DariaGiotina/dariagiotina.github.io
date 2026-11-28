import { useState } from 'react'
import { ui } from '../../content/site'
import { useLang } from '../../i18n'
import { DemoFrame } from './Frame'

/* Two working copies of the storefronts, with their own styles and seeded catalogues:
   - Glamour Glow (ASP.NET Core 8): bag, coupons and orders, using the same rules as CartService
     (free shipping from $50 after discount, $5.99 otherwise, 8% tax, coupon minimums).
   - Blush & Bow (Express 5 + EJS): catalogue, category filter, accent-insensitive search and the
     product page. Its cart was still "coming soon" in the real app, so the button stays disabled here too. */

// ---------- Glamour Glow ----------
type GGProduct = { id: number; name: string; brand: string; emoji: string; price: number; sale?: number; rating: number; badge: 'bestseller' | 'new' | 'sale' | 'limited'; shade?: string }
const GG: GGProduct[] = [
  { id: 1, name: 'Velvet Matte Lipstick', brand: 'Glamour Glow', emoji: '💋', price: 24, rating: 4.9, badge: 'bestseller', shade: 'Rose Petal' },
  { id: 2, name: 'Sunset Dreams Palette', brand: 'Glamour Glow', emoji: '🌅', price: 48, rating: 5, badge: 'bestseller' },
  { id: 3, name: 'Dewy Glow Setting Spray', brand: 'Glamour Glow', emoji: '💦', price: 18.9, rating: 4, badge: 'new' },
  { id: 8, name: 'Moonlight Highlighter', brand: 'Glamour Glow', emoji: '🌙', price: 36, sale: 10, rating: 4.9, badge: 'sale' },
]
const COUPONS: Record<string, { type: 'percentage' | 'fixed'; value: number; min: number }> = {
  GLOW10: { type: 'percentage', value: 10, min: 30 },
  BEAUTY20: { type: 'percentage', value: 20, min: 60 },
  SAVE5: { type: 'fixed', value: 5, min: 25 },
}
const FREE_SHIPPING = 50
const SHIPPING = 5.99
const TAX = 0.08
const priceOf = (p: GGProduct) => (p.sale ? Math.round(p.price * (100 - p.sale)) / 100 : p.price)
const usd = (n: number) => `$${n.toFixed(2)}`
const stars = (r: number) => '★★★★★'.slice(0, Math.round(r)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(r))

type Line = { id: number; qty: number }
type Order = { no: number; lines: Line[]; total: number; discount: number; code: string | null }

function totals(lines: Line[], code: string | null) {
  const subtotal = lines.reduce((s, l) => s + priceOf(GG.find((p) => p.id === l.id)!) * l.qty, 0)
  const c = code ? COUPONS[code] : null
  const valid = c && subtotal >= c.min ? c : null
  const discount = valid ? Math.min(valid.type === 'percentage' ? Math.round(subtotal * valid.value) / 100 : valid.value, subtotal) : 0
  const after = Math.max(0, subtotal - discount)
  const shipping = lines.length && after < FREE_SHIPPING ? SHIPPING : 0
  const tax = after * TAX
  return { subtotal, discount, valid: !!valid, shipping, tax, total: after + shipping + tax, items: lines.reduce((s, l) => s + l.qty, 0) }
}

type SetGG = (s: Partial<GGState> | ((p: GGState) => Partial<GGState>)) => void

function GlamourGlow({ state, set }: { state: GGState; set: SetGG }) {
  const { view, lines, code, msg, added, order, busy } = state
  const [input, setInput] = useState('')
  const sum = totals(lines, code)

  function add(id: number) {
    set((p) => ({
      lines: p.lines.some((l) => l.id === id) ? p.lines.map((l) => (l.id === id ? { ...l, qty: Math.min(10, l.qty + 1) } : l)) : [...p.lines, { id, qty: 1 }],
      added: id,
    }))
    setTimeout(() => set((p) => (p.added === id ? { added: null } : {})), 1100)
  }
  function qty(id: number, q: number) {
    set((p) => ({ lines: q <= 0 ? p.lines.filter((l) => l.id !== id) : p.lines.map((l) => (l.id === id ? { ...l, qty: Math.min(10, q) } : l)) }))
  }
  function apply() {
    const k = input.trim().toUpperCase()
    const c = COUPONS[k]
    if (!k) return
    if (!c) { set({ msg: { ok: false, text: 'This coupon code is not valid.' } }); return }
    if (sum.subtotal < c.min) { set({ msg: { ok: false, text: `Coupon ${k} needs a minimum order of ${usd(c.min)}.` } }); return }
    set({ code: k, msg: { ok: true, text: `Coupon ${k} applied: ${c.type === 'percentage' ? `${c.value}% off` : `${usd(c.value)} off`}.` } })
    setInput('')
  }
  function checkout() {
    set({ busy: true })
    setTimeout(() => set({ busy: false, view: 'done', order: { no: 1000 + Math.floor(Math.random() * 9000), lines, total: sum.total, discount: sum.discount, code: sum.valid ? code : null }, lines: [], code: null, msg: null }), 800)
  }

  return (
    <div className="gg">
      <div className="gg-announce">🎀 FREE SHIPPING on orders over $50 <span>|</span> 💝 Use code <strong>GLOW10</strong> for 10% off!</div>
      <header className="gg-header">
        <button type="button" className="gg-logo" onClick={() => set({ view: 'shop' })}><span>💄</span> Glamour Glow</button>
        <nav className="gg-links"><a>Home</a><a className={view === 'shop' ? 'active' : ''} onClick={() => set({ view: 'shop' })}>Shop</a><a>About</a></nav>
        <div className="gg-actions">
          <span aria-hidden>♡</span>
          <button type="button" className="gg-cart" aria-label={`Cart, ${sum.items} items`} onClick={() => set({ view: 'cart' })}>
            🛒{sum.items > 0 && <span key={sum.items} className="cart-count">{sum.items}</span>}
          </button>
        </div>
      </header>

      {view === 'shop' && (
        <>
          <section className="page-hero"><h1>Shop All ✨</h1><div className="breadcrumb">Home <span>›</span> Shop</div></section>
          <div className="gg-grid">
            {GG.map((p) => (
              <article className="product-card" key={p.id}>
                <div className="product-image">
                  <span className={`product-badge badge-${p.badge}`}>{p.badge === 'sale' ? `-${p.sale}%` : p.badge}</span>
                  <span className="product-emoji" aria-hidden>{p.emoji}</span>
                </div>
                <div className="product-info">
                  <span className="product-brand">{p.brand}</span>
                  <h3>{p.name}</h3>
                  <div className="product-rating"><span>{stars(p.rating)}</span> {p.rating.toFixed(1)}</div>
                  <div className="product-price">{usd(priceOf(p))}{p.sale && <s>{usd(p.price)}</s>}</div>
                  <button type="button" className={`add-to-cart ${added === p.id ? 'ok' : ''}`} onClick={() => add(p.id)}>{added === p.id ? 'Added ✓' : 'Add to Bag'}</button>
                </div>
              </article>
            ))}
          </div>
          {sum.items > 0 && (
            <button type="button" className="gg-toast" onClick={() => set({ view: 'cart' })}>🛍️ {sum.items} in your bag · <u>View cart</u></button>
          )}
        </>
      )}

      {view === 'cart' && (
        <>
          <section className="page-hero"><h1>Shopping Cart 🛒</h1><div className="breadcrumb">Home <span>›</span> Cart</div></section>
          {lines.length === 0 ? (
            <div className="gg-empty">
              <h2>Your cart is empty 🛒</h2>
              <p>Looks like you haven't added any products yet.</p>
              <button type="button" className="btn btn-primary" onClick={() => set({ view: 'shop' })}>Start Shopping 🛍️</button>
            </div>
          ) : (
            <div className="cart-layout">
              <div className="cart-items">
                {lines.map((l) => {
                  const p = GG.find((x) => x.id === l.id)!
                  return (
                    <div className="cart-item" key={l.id}>
                      <div className="cart-item-image" aria-hidden>{p.emoji}</div>
                      <div className="cart-item-details">
                        <span className="product-brand">{p.brand}</span>
                        <h3>{p.name}</h3>
                        {p.shade && <span className="cart-item-shade">Shade: {p.shade}</span>}
                        <div className="quantity-selector">
                          <button type="button" className="qty-btn" disabled={l.qty <= 1} onClick={() => qty(l.id, l.qty - 1)} aria-label="Decrease">−</button>
                          <span className="qty-input">{l.qty}</span>
                          <button type="button" className="qty-btn" disabled={l.qty >= 10} onClick={() => qty(l.id, l.qty + 1)} aria-label="Increase">+</button>
                        </div>
                      </div>
                      <div className="cart-item-total">{usd(priceOf(p) * l.qty)}</div>
                      <button type="button" className="cart-item-remove" title="Remove" aria-label={`Remove ${p.name}`} onClick={() => qty(l.id, 0)}>✕</button>
                    </div>
                  )
                })}
              </div>
              <div className="cart-summary">
                <h2>Order Summary 📋</h2>
                <div className="summary-row"><span>Subtotal ({sum.items} items)</span><span>{usd(sum.subtotal)}</span></div>
                {sum.discount > 0 && <div className="summary-row"><span>Coupon {code}</span><span>−{usd(sum.discount)}</span></div>}
                <div className="summary-row"><span>Shipping</span><span className={sum.shipping === 0 ? 'free-shipping' : ''}>{sum.shipping === 0 ? 'FREE 🎉' : usd(sum.shipping)}</span></div>
                <div className="summary-row"><span>Estimated Tax</span><span>{usd(sum.tax)}</span></div>
                <form className="coupon-form" onSubmit={(e) => { e.preventDefault(); apply() }}>
                  <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Coupon code..." aria-label="Coupon code" />
                  <button type="submit" className="btn btn-outline btn-sm">Apply</button>
                </form>
                {code && !sum.valid && <p className="gg-msg bad">Coupon {code} needs {usd(COUPONS[code].min)}+ to apply.</p>}
                {msg && <p className={`gg-msg ${msg.ok ? 'good' : 'bad'}`}>{msg.text}</p>}
                <div className="summary-row summary-total"><span>Total</span><span>{usd(sum.total)}</span></div>
                <button type="button" className="btn btn-primary gg-checkout" disabled={busy} onClick={checkout}>{busy ? 'Placing order…' : 'Proceed to Checkout 💳'}</button>
                <button type="button" className="continue-shopping" onClick={() => set({ view: 'shop' })}>← Continue Shopping</button>
              </div>
            </div>
          )}
        </>
      )}

      {view === 'done' && order && (
        <div className="gg-done">
          <div className="gg-done__icon" aria-hidden>💖</div>
          <h2>Thank you for your order!</h2>
          <p>Order <b>#{order.no}</b> · Status: <span className="gg-status">Pending</span></p>
          <ul>
            {order.lines.map((l) => {
              const p = GG.find((x) => x.id === l.id)!
              return <li key={l.id}><span>{p.emoji} {p.name} × {l.qty}</span><span>{usd(priceOf(p) * l.qty)}</span></li>
            })}
            {order.discount > 0 && <li><span>Coupon {order.code}</span><span>−{usd(order.discount)}</span></li>}
            <li className="tot"><span>Total paid</span><span>{usd(order.total)}</span></li>
          </ul>
          <p className="gg-small">Saved to your order history in Profile. Stock was checked for every item before placing it.</p>
          <button type="button" className="btn btn-primary" onClick={() => set({ view: 'shop', order: null })}>Continue Shopping 🛍️</button>
        </div>
      )}
    </div>
  )
}

type GGState = { view: 'shop' | 'cart' | 'done'; lines: Line[]; code: string | null; msg: { ok: boolean; text: string } | null; added: number | null; order: Order | null; busy: boolean }
const GG_INIT: GGState = { view: 'shop', lines: [], code: null, msg: null, added: null, order: null, busy: false }

// ---------- Blush & Bow ----------
type BBProduct = { slug: string; name: string; category: string; emoji: string; priceCents: number; stock: number; description: string; specs: Record<string, string>; delivery: string[]; supplier: string }
const DELIVERY: Record<string, { name: string; priceCents: number; eta: string }> = {
  standard: { name: 'Standard courier', priceCents: 1599, eta: '2–3 business days' },
  express: { name: 'Express courier', priceCents: 2499, eta: '24 hours' },
  locker: { name: 'Locker pickup', priceCents: 999, eta: '1–2 days' },
}
const BB: BBProduct[] = [
  { slug: 'fluffy-pink-planner', name: 'Fluffy Pink Planner', category: 'Stationery', emoji: '📒', priceCents: 4999, stock: 12, description: 'A planner with a fluffy pink cover, dotted pages and a satin bookmark.', specs: { Size: 'A5', Pages: '160, dotted', Cover: 'pink plush' }, delivery: ['standard', 'express', 'locker'], supplier: 'Pink Atelier Ltd' },
  { slug: 'xl-satin-bow', name: 'XL Satin Bow', category: 'Hair Accessories', emoji: '🎀', priceCents: 2499, stock: 20, description: 'A big powder-pink satin bow on a sturdy metal clip.', specs: { Material: 'satin', Width: '18 cm', Fastening: 'metal clip' }, delivery: ['standard', 'express', 'locker'], supplier: 'Petal Crafts' },
  { slug: 'pink-velvet-headband', name: 'Pink Velvet Headband', category: 'Hair Accessories', emoji: '🎀', priceCents: 3499, stock: 2, description: 'A wide velvet headband with a decorative knot on top.', specs: { Material: 'velvet', Color: 'raspberry pink', Width: '4 cm' }, delivery: ['standard', 'express'], supplier: 'Petal Crafts' },
  { slug: 'pearl-hair-clips', name: 'Pearl Hair Clips', category: 'Hair Accessories', emoji: '🎀', priceCents: 1999, stock: 0, description: 'A set of gold hair clips decorated with tiny pearls, perfect for special days.', specs: { Pieces: '6', Material: 'gold-tone metal, faux pearls' }, delivery: ['standard'], supplier: 'Sweet Design' },
  { slug: 'strawberry-lip-balm', name: 'Strawberry Lip Balm', category: 'Beauty', emoji: '💄', priceCents: 1599, stock: 28, description: 'A moisturizing lip balm with shea butter and a ripe strawberry scent.', specs: { Size: '4.5 g', Scent: 'strawberry', Ingredients: 'shea butter, vitamin E' }, delivery: ['standard', 'express', 'locker'], supplier: 'Sweet Design' },
  { slug: 'creme-brulee-candle', name: 'Crème Brûlée Candle', category: 'Decor', emoji: '🕯️', priceCents: 5499, stock: 14, description: 'A soy wax candle in a pink glass jar with a cotton wick and a sweet vanilla scent.', specs: { Wax: 'soy', 'Burn time': 'about 35 hours', Scent: 'vanilla and caramel' }, delivery: ['standard', 'express'], supplier: 'Petal Crafts' },
]
const CATS = [{ name: 'Stationery', emoji: '📒' }, { name: 'Hair Accessories', emoji: '🎀' }, { name: 'Beauty', emoji: '💄' }, { name: 'Decor', emoji: '🕯️' }]
const ron = (c: number) => `${(c / 100).toFixed(2)} RON`
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
const img = (slug: string) => `${import.meta.env.BASE_URL}images/demo/bb-${slug}.jpg`

type BBState = { q: string; cat: string | null; open: string | null; touched: boolean }
const BB_INIT: BBState = { q: '', cat: null, open: null, touched: false }

function BlushBow({ state, set }: { state: BBState; set: (s: Partial<BBState>) => void }) {
  const { q, cat, open } = state
  const list = BB.filter((p) => (!cat || p.category === cat) && (!q || norm(p.name).includes(norm(q))))
  const p = open ? BB.find((x) => x.slug === open)! : null
  return (
    <div className="bb">
      <header className="bb-header">
        <button type="button" className="bb-logo" onClick={() => set({ open: null, cat: null, q: '' })}>Blush &amp; Bow <span aria-hidden>🎀</span></button>
        <form className="bb-search" role="search" onSubmit={(e) => { e.preventDefault(); set({ open: null, touched: true }) }}>
          <input type="search" value={q} onChange={(e) => set({ q: e.target.value, open: null, touched: true })} placeholder="Search cute things…" aria-label="Search products" />
          <button type="submit" aria-label="Search">🔍</button>
        </form>
        <nav className="bb-nav"><a aria-current={!open ? 'page' : undefined}>Shop</a><a>Log in</a><span className="icon-link" aria-hidden>♡<span className="count">0</span></span><span className="icon-link" aria-hidden>👜<span className="badge">0</span></span></nav>
      </header>

      {!p && (
        <div className="bb-body">
          <ul className="bb-cats">
            <li><button type="button" className={`chip ${!cat ? 'on' : ''}`} onClick={() => set({ cat: null, touched: true })}>All</button></li>
            {CATS.map((c) => (
              <li key={c.name}><button type="button" className={`chip ${cat === c.name ? 'on' : ''}`} onClick={() => set({ cat: c.name, touched: true })}><span aria-hidden>{c.emoji}</span> {c.name}</button></li>
            ))}
          </ul>
          <h2 className="bb-title">{cat ?? (q ? `Results for “${q}”` : 'New arrivals ✨')}</h2>
          {list.length === 0 ? (
            <div className="empty-state"><p aria-hidden>🌸</p><p>No cute things match that search… yet!</p></div>
          ) : (
            <ul className="product-grid">
              {list.map((x) => (
                <li key={x.slug}>
                  <button type="button" className="product-card" onClick={() => set({ open: x.slug })}>
                    <span className="product-card__photo">
                      <img className="product-image" src={img(x.slug)} alt={x.name} loading="lazy" />
                      {x.stock === 0 ? <span className="sticker sticker--cherry">Out of stock</span> : x.stock < 5 ? <span className="sticker sticker--butter">Only {x.stock} left</span> : null}
                    </span>
                    <span className="product-card__name">{x.name}</span>
                    <span className="price">{ron(x.priceCents)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {p && (
        <div className="bb-body">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <a onClick={() => set({ open: null, cat: null })}>Shop</a><span aria-hidden>›</span>
            <a onClick={() => set({ open: null, cat: p.category })}>{p.category}</a><span aria-hidden>›</span>
            <span aria-current="page">{p.name}</span>
          </nav>
          <article className="product-detail">
            <div className="product-detail__media taped"><img className="product-image" src={img(p.slug)} alt={p.name} /></div>
            <div className="product-detail__info">
              <h1>{p.name}</h1>
              <p className="price">{ron(p.priceCents)}</p>
              <p>{p.stock === 0 ? <span className="pill pill--cherry">Out of stock</span> : p.stock < 5 ? <span className="pill pill--butter">Only {p.stock} left!</span> : <span className="pill pill--mint">In stock</span>}</p>
              <p>{p.description}</p>
              <div className="product-detail__actions">
                {p.stock > 0 && <button className="btn btn-primary" type="button" disabled title="Coming soon">👜 Add to cart</button>}
                <button className="btn btn-ghost" type="button" disabled title="Coming soon" aria-label="Add to wishlist">♡</button>
              </div>
              <h2>Specifications</h2>
              <table className="specs-table"><tbody>{Object.entries(p.specs).map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody></table>
              <h2>Delivery</h2>
              <ul className="delivery-chips">{p.delivery.map((d) => <li key={d} className="chip">🚚 {DELIVERY[d].name} · {ron(DELIVERY[d].priceCents)} · {DELIVERY[d].eta}</li>)}</ul>
              <p className="muted">Supplier: {p.supplier}</p>
            </div>
          </article>
        </div>
      )}
    </div>
  )
}

// ---------- Window ----------
export function ShopDemo() {
  const { t } = useLang()
  const [tab, setTab] = useState<'gg' | 'bb'>('gg')
  const [gg, setGG] = useState<GGState>(GG_INIT)
  const [bb, setBB] = useState<BBState>(BB_INIT)
  const setG: SetGG = (s) => setGG((p) => ({ ...p, ...(typeof s === 'function' ? s(p) : s) }))
  const setB = (s: Partial<BBState>) => setBB((p) => ({ ...p, ...s }))

  const isGG = tab === 'gg'
  const step = isGG
    ? gg.view === 'done' ? 3 : gg.lines.length && gg.code ? 2 : gg.lines.length ? 1 : 0
    : bb.open ? 2 : bb.touched ? 1 : 0
  const url = isGG
    ? `localhost:5001/Home/${gg.view === 'shop' ? 'Shop' : gg.view === 'cart' ? 'Cart' : 'Profile'}`
    : `localhost:3000/products${bb.open ? `/${bb.open}` : bb.cat ? `?category=${norm(bb.cat).replace(/\s+/g, '-')}` : bb.q ? `?q=${encodeURIComponent(bb.q)}` : ''}`

  return (
    <DemoFrame
      hint={t(isGG ? ui.demoShopHint : ui.demoBrowseHint)}
      tabs={[{ key: 'gg', icon: '💄', label: 'Glamour Glow' }, { key: 'bb', icon: '🎀', label: 'Blush & Bow' }]}
      tab={tab}
      onTab={(k) => setTab(k as 'gg' | 'bb')}
      url={url}
      view={isGG ? gg.view : `${bb.open}`}
      onReset={() => (isGG ? setGG(GG_INIT) : setBB(BB_INIT))}
      steps={isGG ? [t(ui.demoStepBag), t(ui.demoStepCoupon), t(ui.demoStepCheckout), t(ui.demoStepOrder)] : [t(ui.demoStepBrowse), t(ui.demoStepFilter), t(ui.demoStepProduct)]}
      step={step}
      caption={t(isGG ? ui.demoCaptionGG : ui.demoCaptionBB)}
    >
      {isGG ? <GlamourGlow state={gg} set={setG} /> : <BlushBow state={bb} set={setB} />}
    </DemoFrame>
  )
}
