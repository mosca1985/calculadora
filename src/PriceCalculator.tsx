import { useState, useMemo } from "react";
import "./PriceCalculator.css";

type Point = [qty: number, price: number];

const CLIP_CURVE: Point[] = [[1, 539], [5, 489], [10, 389]];
const IMG_CURVE: Point[] = [[1, 447], [10, 397], [20, 347]];
const CLIP_TIERS = { performance: 5, volume: 10 };
const IMG_TIERS = { performance: 10, volume: 20 };

function priceFor(qty: number, curve: Point[]): number {
  if (qty <= 0) return 0;
  if (qty <= curve[0][0]) return curve[0][1];
  for (let i = 0; i < curve.length - 1; i++) {
    const [q1, p1] = curve[i];
    const [q2, p2] = curve[i + 1];
    if (qty <= q2) {
      const t = (qty - q1) / (q2 - q1);
      return p1 + t * (p2 - p1);
    }
  }
  return curve[curve.length - 1][1]; // piso: preço da última faixa, nunca cai abaixo
}

const fmt = (n: number) =>
  Math.max(0, n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

type PayMethod = "pix" | "card";
type DiscountMode = "percent" | "fixed";

export default function PriceCalculator() {
  const [qtyClip, setQtyClip] = useState(0);
  const [qtyImg, setQtyImg] = useState(0);
  const [payMethod, setPayMethod] = useState<PayMethod>("pix");
  const [discountMode, setDiscountMode] = useState<DiscountMode>("fixed");
  const [discountValue, setDiscountValue] = useState(0);

  const calc = useMemo(() => {
    const clipUnit = priceFor(qtyClip, CLIP_CURVE);
    const imgUnit = priceFor(qtyImg, IMG_CURVE);
    const clipSub = clipUnit * qtyClip;
    const imgSub = imgUnit * qtyImg;
    const subtotal = clipSub + imgSub;

    const pixDiscount = payMethod === "pix" ? subtotal * 0.1 : 0;

    const extraDiscount =
      discountMode === "percent"
        ? (subtotal - pixDiscount) * (discountValue / 100)
        : discountValue;

    const total = Math.max(0, subtotal - pixDiscount - extraDiscount);

    const badges: { label: string; tone: "accent" | "success" }[] = [];
    if (qtyClip >= CLIP_TIERS.performance && qtyClip < CLIP_TIERS.volume)
      badges.push({ label: "Pacote Performance ativado (clips)", tone: "accent" });
    if (qtyClip >= CLIP_TIERS.volume)
      badges.push({ label: "Pacote Volume ativado (clips)", tone: "success" });
    if (qtyImg >= IMG_TIERS.performance && qtyImg < IMG_TIERS.volume)
      badges.push({ label: "Pacote Performance ativado (imagens)", tone: "accent" });
    if (qtyImg >= IMG_TIERS.volume)
      badges.push({ label: "Pacote Volume ativado (imagens)", tone: "success" });

    return { clipUnit, imgUnit, clipSub, imgSub, subtotal, pixDiscount, extraDiscount, total, badges };
  }, [qtyClip, qtyImg, payMethod, discountMode, discountValue]);

  return (
    <div className="finance-card">
      <div className="finance-header">
        <span>Orçamento</span>
        <span className="muted">
          {(qtyClip > 0 ? 1 : 0) + (qtyImg > 0 ? 1 : 0)} itens
        </span>
      </div>

      <div className="finance-row">
        <span className="label">Clips</span>
        <input
          type="number" min={0} max={60} value={qtyClip}
          onChange={(e) => setQtyClip(Math.max(0, Number(e.target.value)))}
        />
        <span className="unit-price">{qtyClip > 0 ? fmt(calc.clipUnit) : "-"}</span>
        <span className="subtotal">{fmt(calc.clipSub)}</span>
      </div>

      <div className="finance-row">
        <span className="label">Imagens</span>
        <input
          type="number" min={0} max={60} value={qtyImg}
          onChange={(e) => setQtyImg(Math.max(0, Number(e.target.value)))}
        />
        <span className="unit-price">{qtyImg > 0 ? fmt(calc.imgUnit) : "-"}</span>
        <span className="subtotal">{fmt(calc.imgSub)}</span>
      </div>

      {calc.badges.length > 0 && (
        <div className="badge-row">
          {calc.badges.map((b) => (
            <span key={b.label} className={`badge badge-${b.tone}`}>{b.label}</span>
          ))}
        </div>
      )}

      <div className="section">
        <p className="muted small">Pagamento</p>
        <div className="pay-toggle">
          <button
            className={payMethod === "pix" ? "active" : ""}
            onClick={() => setPayMethod("pix")}
          >Pix</button>
          <button
            className={payMethod === "card" ? "active" : ""}
            onClick={() => setPayMethod("card")}
          >Cartão</button>
        </div>
      </div>

      {payMethod === "pix" && calc.subtotal > 0 && (
        <div className="discount-line">
          <span>Pix · 10% off aplicado</span>
          <span>- {fmt(calc.pixDiscount)}</span>
        </div>
      )}

      <div className="section">
        <div className="discount-header">
          <p className="muted small">Desconto adicional</p>
          <div className="mode-toggle">
            <button
              className={discountMode === "percent" ? "active" : ""}
              onClick={() => setDiscountMode("percent")}
            >%</button>
            <button
              className={discountMode === "fixed" ? "active" : ""}
              onClick={() => setDiscountMode("fixed")}
            >R$</button>
          </div>
        </div>
        <input
          type="number" min={0} value={discountValue}
          onChange={(e) => setDiscountValue(Math.max(0, Number(e.target.value)))}
        />
      </div>

      <div className="total-row">
        <span className="muted small">Total a pagar</span>
        <span className="total-value">{fmt(calc.total)}</span>
      </div>
    </div>
  );
}
