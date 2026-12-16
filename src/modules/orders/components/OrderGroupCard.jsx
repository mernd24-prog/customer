import { Link } from 'react-router-dom';
import { getOrderId, getOrderNumber, formatOrderDate } from '../../../utils/pages/orderUtils';
import { getOpaqueOrderPath } from '../../../utils/routeTokens';

export default function OrderGroupCard({ order, visibleItemCount, children }) {
  const id = getOrderId(order);
  const number = getOrderNumber(order) || id;
  const date = formatOrderDate(order?.created_at || order?.createdAt);
  const title = `Order ${number || 'details'}`;
  return (
    <section aria-label={title} className="overflow-hidden rounded-lg border border-[#E4CA8E] bg-white">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#E4CA8E] bg-[#FAF6ED] px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="break-all text-sm font-semibold text-[#1B1D60]">{title}</p>
          <p className="mt-1 text-xs text-[#65718b]">
            {date && `Placed on ${date} · `}{visibleItemCount} {visibleItemCount === 1 ? 'item' : 'items'} shown
          </p>
        </div>
        {id && <Link to={getOpaqueOrderPath(id)} className="shrink-0 text-sm font-semibold text-[#1B1D60] underline underline-offset-4">View order</Link>}
      </header>
      <div className="divide-y divide-[#E5E1DA]">{children}</div>
    </section>
  );
}
