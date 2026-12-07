import { Heart } from "lucide-react";
import { cn } from "../../../utils/common";
import DynamicButton from "../../../components/ui/button/button.jsx";
import IconButton from "../../../components/ui/buttons/IconButton";

const actionButtonClass =
  "flex min-w-0 min-h-[52px] flex-col items-center justify-center gap-1 px-2 py-1.5 text-sm font-semibold text-[#51545A] transition-none hover:bg-[#F5F0E7] hover:text-[var(--customer-navy)] sm:min-h-[40px] sm:flex-row sm:gap-2 sm:px-4 sm:py-1.5 sm:text-base";

export function WishlistHeart({
  active = false,
  variant = "default",
  iconSize = 16,
  className = "",
}) {
  const isOutlineHeart = variant === "outlineHeart";
  const isFilledHeart = variant === "filledHeart";

  return (
    <Heart
      size={iconSize}
      strokeWidth={1.8}
      fill={isFilledHeart ? "var(--customer-navy)" : !isOutlineHeart && active ? "#e11d48" : "none"}
      stroke={!isFilledHeart && active ? "#e11d48" : "var(--customer-navy)"}
      className={cn("shrink-0 transition-none", className)}
      aria-hidden="true"
    />
  );
}

export default function WishlistButton({
  active = false,
  label = "product",
  onClick,
  className = "",
  appearance = "icon",
  variant = "default",
  iconSize = 16,
  buttonAppearance = "product",
  size = "iconSm",
  actionLabel,
  ariaLabel,
  to,
  children,
  disabled = false,
}) {
  const isAction = appearance === "action";
  const actionText = actionLabel || (active ? "Remove from wishlist" : "Add to wishlist");
  const accessibleLabel = active
    ? `Remove ${label} from wishlist`
    : `Add ${label} to wishlist`;
  const ButtonComponent = isAction ? DynamicButton : IconButton;

  return (
    <ButtonComponent
      type="button"
      title={ariaLabel || (isAction ? actionText : accessibleLabel)}
      aria-label={ariaLabel || (isAction ? actionText : accessibleLabel)}
      aria-pressed={isAction || ariaLabel ? undefined : active}
      onClick={onClick}
      disabled={disabled}
      to={to}
      {...(!isAction ? { appearance: buttonAppearance } : {})}
      {...(isAction ? { variant: "unstyled", shape: "none" } : { size })}
      className={cn(
        isAction
          ? actionButtonClass
          : active && "bg-rose-50 text-rose-500 focus-visible:ring-rose-300/40",
        className,
      )}
    >
      <WishlistHeart active={active} variant={variant} iconSize={iconSize} />
      {isAction && <span className="truncate">{actionText}</span>}
      {children}
    </ButtonComponent>
  );
}
