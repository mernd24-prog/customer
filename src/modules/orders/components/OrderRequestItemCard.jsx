import { Package } from "lucide-react";
import { formatMoney } from "../../../utils/ecommerce";

export default function OrderRequestItemCard({
  image,
  title,
  price,
  currency = "INR",
  quantity,
  meta,
  control,
  className = "",
}) {
  const imageAlt = typeof title === "string" ? title : "Order item";
  return (
    <div className={`flex min-w-0 items-start gap-2.5 rounded-lg bg-white  ${className}`}>
      {control}
      {image ? (
        <img
          src={image}
          alt={imageAlt}
          className="h-10 w-10 shrink-0 rounded-lg border border-[#EFE5D2] bg-white object-contain p-1 sm:h-12 sm:w-12"
        />
      ) : (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#EFE5D2] bg-[#FFF8E7] text-[#CE9F2D] sm:h-12 sm:w-12">
          <Package size={22} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 break-words text-xs font-bold leading-snug text-[#1B1D60] sm:text-sm">
          {title}
        </p>
        {quantity !== undefined && (
          <p className="text-[11px] leading-4 text-[#5F6078]">Qty: {quantity}</p>
        )}
        {meta}
      </div>
      {price !== undefined && price !== null && Number(price) > 0 && (
        <span className="max-w-[28%] shrink text-right text-[11px] font-bold leading-tight text-[#1B1D60] sm:max-w-none sm:shrink-0 sm:text-sm">
          {formatMoney(price, currency)}
        </span>
      )}
    </div>
  );
}
