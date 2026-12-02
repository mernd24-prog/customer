import OtpInput from "../../../components/ui/OtpInput";

export default function AuthOtpField({
  label = "OTP Code",
  name = "otp",
  registration,
  watch,
  setValue,
  value,
  onChange,
  error,
  required = true,
  showLabel = true,
}) {
  const otpValue = watch ? watch(name) || "" : value || "";
  const errorMessage = error?.message || error || "";

  const handleChange = (nextValue) => {
    const cleanedValue = String(nextValue || "").replace(/\D/g, "").slice(0, 6);

    if (setValue) {
      setValue(name, cleanedValue, { shouldValidate: true, shouldDirty: true });
    } else {
      onChange?.(cleanedValue);
    }
  };

  return (
    <div className={showLabel ? "grid gap-1 text-sm font-medium text-[var(--customer-ink)]" : ""}>
      {showLabel && (
        <span>
          {label}
          {required && <span className="ml-0.5 text-red-500">*</span>}
        </span>
      )}
      {registration && (
        <input type="hidden" {...registration} value={otpValue} readOnly />
      )}
      <OtpInput
        value={otpValue}
        onChange={handleChange}
        error={errorMessage}
        showErrorMessage={false}
      />
      {showLabel && (
        <span className="min-h-1 text-xs leading-4 font-normal text-red-600" aria-live="polite">
          {errorMessage}
        </span>
      )}
    </div>
  );
}
