import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";

import DynamicButton from "./button/button.jsx";

export default function FormField({
  placeholder,
  error,
  id,
  label,
  registration,
  inputRef,
  type = "text",
  as: Component = "input",
  className = "",
  fieldClassName = "",
  loading = false,
  required = false,
  reserveErrorSpace = true,
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const inputType = isPassword && showPassword ? "text" : type;
  const isWallet = props.mode === "wallet";
  const isRequired = Boolean(required || registration?.required || props.required);

  const isPhone =
    type === "tel" ||
    id?.toLowerCase().includes("phone") ||
    registration?.name?.toLowerCase().includes("phone");
  const isPostalCode =
    id?.toLowerCase().includes("postalcode") ||
    registration?.name?.toLowerCase().includes("postalcode");
  const isEmail =
    type === "email" ||
    id?.toLowerCase().includes("email") ||
    registration?.name?.toLowerCase().includes("email");
  const isTextOnly =
    id?.toLowerCase().includes("name") ||
    registration?.name?.toLowerCase().includes("name") ||
    id?.toLowerCase().includes("city") ||
    registration?.name?.toLowerCase().includes("city");
  const isCoupon =
    id?.toLowerCase().includes("coupon") ||
    registration?.name?.toLowerCase().includes("coupon");

  const handleChange = (e) => {
    if (isWallet) {
      e.target.value = e.target.value
        .replace(/[^0-9.]/g, "")
        .replace(/(\..*)\./g, "$1");
    } else if (isPhone) {
      e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10);
    } else if (isPostalCode) {
      e.target.value = e.target.value.replace(/\D/g, "");
    } else if (isEmail) {
      e.target.value = e.target.value.trim().slice(0, 254);
    } else if (isTextOnly) {
      e.target.value = e.target.value.replace(/[^A-Za-z\s'.-]/g, "");
    } else if (isCoupon) {
      e.target.value = e.target.value.slice(0, 7);
    }

    registration?.onChange?.(e);
    props.onChange?.(e);
  };

  return (
    <label
      className="grid gap-1.5 text-sm lg:text-base font-medium text-[var(--customer-ink)]"
      htmlFor={id}
    >
      {label ? (
        <span>
          {label}
          {isRequired && <span className="ml-0.5 text-red-500">*</span>}
        </span>
      ) : null}
      <span className={`relative ${fieldClassName}`}>
        <Component
          ref={inputRef}
          placeholder={placeholder}
          id={id}
          type={Component === "textarea" ? undefined : inputType}
          inputMode={isWallet ? "decimal" : undefined}
          className={`customer-input ${Component === "textarea" ? "resize-y" : ""} ${error?.message ? "!border-red-500 focus:!border-red-500" : ""} ${isPassword || loading ? "!pr-12" : ""} ${className}`}
          aria-invalid={Boolean(error)}
          {...registration}
          {...props}
          onChange={handleChange}
          maxLength={props.maxLength ?? (isPassword ? 16 : isEmail ? 254 : undefined)}
          rows={Component === "textarea" ? (props.rows ?? 4) : undefined}
        />
        {loading ? (
          <div className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[#CE9F2D]">
            <Loader2 size={18} className="animate-spin text-[#CE9F2D]" />
          </div>
        ) : isPassword ? (
          <DynamicButton
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={(event) => {
              event.preventDefault();
              setShowPassword((currentValue) => !currentValue);
            }}
            className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md p-0 text-[var(--customer-muted)] transition-all duration-300 ease-in-out hover:bg-[var(--customer-gold-soft)] hover:text-[var(--customer-navy)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--customer-gold)]/40"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </DynamicButton>
        ) : null}
      </span>
      {(reserveErrorSpace || error?.message) && (
        <span className={`${reserveErrorSpace ? "min-h-4" : ""} text-xs leading-4 font-normal text-red-600`}>
          {error?.message}
        </span>
      )}
    </label>
  );
}
