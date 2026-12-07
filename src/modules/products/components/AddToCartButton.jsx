import { ShoppingCart } from "lucide-react";
import { cn } from "../../../utils/common";

import { DynamicButton } from "../../../components/ui/button";
import IconButton from "../../../components/ui/buttons/IconButton";
export default function AddToCartButton({
  label = "Add to cart",
  disabled = false,
  compact = false,
  onClick,
  className = "",
}) {
  if (compact) {
    return (
      <IconButton
        appearance="ghost"
        size="iconSm"
        disabled={disabled}
        title={label}
        aria-label={label}
        onClick={onClick}
        className={cn(disabled && "cursor-not-allowed opacity-60", className)}
      >
        <ShoppingCart size={18} />
      </IconButton>
    );
  }

  return (
    <DynamicButton
      disabled={disabled}
      title={label}
      aria-label={label}
      onClick={onClick}
      variant="primary"
      size="md"
      shape="rounded"
      className={cn(
        "inline-flex items-center justify-center gap-2",
        disabled && "cursor-not-allowed opacity-60",
        className,
      )}
    >
      <ShoppingCart size={18} />
      <span>{label}</span>
    </DynamicButton>
  );
}
