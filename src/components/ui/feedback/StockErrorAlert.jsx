import { GoldOutlineButton } from "../button/buttonSpecialized";
import { DynamicButton } from "../button/button";

export default function StockErrorAlert({
  title,
  reasonSummary,
  items = [],
  actionLabel,
  onAction,
  actionClassName = "",
  onItemClick,
  className = "",
}) {
  return (
    <section
      role="alert"
      aria-live="polite"
      className={`rounded-lg border border-red-200 bg-gradient-to-r from-red-50 to-white px-4 py-2 sm:px-5 sm:py-2.5 ${className}`}
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-1 sm:items-center sm:gap-4">
          <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center sm:mt-0 sm:h-10 sm:w-10">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4 sm:h-8 sm:w-8"
            >
              <path
                d="M10.27 3.86a2 2 0 0 1 3.46 0l8.1 14.02A2 2 0 0 1 20.1 21H3.9a2 2 0 0 1-1.73-3.12l8.1-14.02Z"
                fill="#DC2626"
              />
              <path
                d="M12 9v4"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="12" cy="17" r="1" fill="white" />
            </svg>
          </div>

          <div className="min-w-0 flex-1 border-l-0 pl-0 sm:border-l sm:border-red-200 sm:pl-4">
            <h3 className="text-sm font-bold leading-5 text-red-700 sm:text-base">
              {title}
              {reasonSummary && (
                <span className="ml-1 font-semibold">({reasonSummary})</span>
              )}
            </h3>
            {items.length > 0 && (
              <div className="mt-0.5 min-w-0 space-y-0.5 text-xs leading-4 text-slate-700 sm:text-sm">
                {items.map((item, index) => {
                  const itemName = item.title || item.name || "Product";

                  return (
                    <div
                      key={item.lineKey || item.productId || index}
                      className={`min-w-0 ${items.length > 1 ? "flex items-start gap-1" : "truncate"}`}
                      title={itemName}
                    >
                      {items.length > 1 && (
                        <span aria-hidden="true" className="shrink-0 text-red-500">
                          •
                        </span>
                      )}
                      {onItemClick ? (
                        <DynamicButton
                          variant="link"
                          onClick={() => onItemClick(item)}
                          className="block min-w-0 max-w-full flex-1 truncate !text-left !font-semibold !text-red-700 hover:!text-red-700 focus-visible:outline-none focus-visible:underline"
                        >
                          {itemName}
                        </DynamicButton>
                      ) : (
                        <span className="block min-w-0 max-w-full flex-1 truncate font-semibold text-[#1B1D60]">
                          {itemName}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        {actionLabel && onAction && (
          <GoldOutlineButton
          size='xs'
          
            onClick={onAction}
            className={`border !border-red-400  !text-red-700 hover:!bg-red-50${actionClassName}`}
          >
            {actionLabel}
          </GoldOutlineButton>
        )}
      </div>
    </section>
  );
}
