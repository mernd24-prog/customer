import React, { forwardRef } from "react";
import { cn } from "../../../utils/common";
import DynamicButton from "../button/button.jsx";

const IconButton = forwardRef(function IconButton(
  { appearance = "header", className = "", size, children, ...props },
  ref,
) {
  const appearanceConfig = {
    header: { variant: "headerIconOutlined", size: size || "icon", className: "transition-none" },
    gallery: {
      variant: "unstyled",
      className: "flex h-8 w-8 items-center justify-center rounded-full border border-blue/60 bg-[#F5F8FB] p-0 transition-[color,background-color,border-color,box-shadow] duration-300 ease-in-out hover:bg-[#EAF0F8] hover:shadow-sm sm:h-10 sm:w-10",
    },
    product: {
      variant: "unstyled",
      className: "flex h-[26px] w-[26px] min-h-[26px] min-w-[26px] items-center justify-center rounded-full border border-black/5 bg-white/90 p-0 text-[var(--customer-navy)] shadow-sm transition-colors hover:bg-[var(--customer-gold-soft)] sm:h-8 sm:w-8 sm:min-h-8 sm:min-w-8",
    },
    search: {
      variant: "unstyled",
      shape: "none",
      className: "flex h-full w-[42px] shrink-0 items-center justify-center rounded-r-full bg-[#CE9F2D] text-[#03014D] transition-all duration-200 hover:bg-[#CE9F2D]/95 active:scale-[0.98] min-[375px]:w-[44px] min-[425px]:w-[48px] sm:w-[64px]",
    },
    filterSearch: {
      variant: "unstyled",
      className: "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F4F4F6] text-[#6F7480] transition-colors duration-200 hover:bg-[#ECECF0]",
    },
    ghost: { variant: "iconGhost", size: size || "iconSm", className: "" },
  }[appearance] || { variant: "headerIconOutlined", size: size || "icon", className: "transition-none" };

  return (
    <DynamicButton
      ref={ref}
      variant={appearanceConfig.variant}
      size={appearanceConfig.size}
      shape={appearanceConfig.shape || "circle"}
      className={cn(appearanceConfig.className, className)}
      {...props}
    >
      {children}
    </DynamicButton>
  );
});

export default IconButton;
