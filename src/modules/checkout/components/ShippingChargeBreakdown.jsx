import { formatMoney } from '../../../utils/ecommerce/money';

export default function ShippingChargeBreakdown({ lines = [], compact = false, currency = 'INR' }) {
  if (!lines.length) return null;
  return <div className="mt-2 grid gap-2 text-xs text-[#65718b]">
    {lines.map((line, index) => <div key={line.id || index} className="flex justify-between gap-3">
      <span className="min-w-0">
        {compact ? 'Shipping' : `${line.sellerLabel} · ${line.label}`}
        {compact && line.type === 'profile' && <span className="block text-[11px]">{line.label} · charged once for this product</span>}
        {!compact && line.type === 'profile' && <span className="block text-[11px]">
          {(line.items || []).map(item => `${item.title || 'Product'} (Qty: ${item.quantity || 1})`).join(', ')}
          <span className="block">{line.items?.length > 1 ? 'One shared shipping charge for these products' : 'Charged once for this product'}</span>
        </span>}
      </span>
      <span className="shrink-0 font-medium text-[#1B1D60]">{Number(line.amount) === 0 ? 'FREE' : formatMoney(line.amount, currency)}</span>
    </div>)}
  </div>;
}
