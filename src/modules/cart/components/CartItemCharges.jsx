import { Loader2, CircleAlert } from 'lucide-react';
import { formatMoney } from '../../../utils/ecommerce/money';

// Compact item-wise presentation inside the cart's side summary only.
export default function CartItemCharges({ item, share, loading, issue, hasAddress }) {
  return <div className="min-w-0 py-3 first:pt-0 last:pb-0">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p title={item.title} className="line-clamp-2 text-xs font-semibold leading-5 text-[#2E2E2E] sm:text-sm">{item.title}</p>
        <p className="mt-0.5 text-xs text-[#65718b]">Qty: {item.quantity}</p>
      </div>
      <span className="shrink-0 pt-0.5 text-sm font-semibold text-[#1B1D60]">{formatMoney(share?.subtotal ?? item.price * item.quantity, 'INR')}</span>
    </div>
    {issue ? <p className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-[#8B5E23]"><CircleAlert size={13} className="mt-1 shrink-0" aria-hidden="true" />{issue}</p>
      : loading ? <p role="status" className="mt-2 flex items-center gap-1.5 text-xs text-[#65718b]"><Loader2 size={13} className="animate-spin" aria-hidden="true" />Checking charges…</p>
      : share ? <div className="mt-2 grid gap-1 text-xs text-[#65718b]">
        <div className="flex justify-between gap-3"><span>Shipping</span><span className="shrink-0 font-medium text-[#1B1D60]">{share.shipping > 0 ? formatMoney(share.shipping, 'INR') : 'No charge allocated'}</span></div>
        {(share.platformFee > 0 || share.platformFeeTax > 0) && <div className="flex justify-between gap-3"><span>Platform fee{share.platformFeeTax > 0 ? ' (incl. GST)' : ''}</span><span className="shrink-0 font-medium text-[#1B1D60]">{formatMoney(share.platformFee + share.platformFeeTax, 'INR')}</span></div>}
      </div> : <p className="mt-2 text-xs leading-5 text-[#65718b]">{hasAddress ? 'Charges pending item validation' : 'Charges calculated at checkout'}</p>}
  </div>;
}
