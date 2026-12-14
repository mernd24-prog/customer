import { useAnimatedPresence } from "../../../hooks/useAnimatedPresence";
  import BaseModal from "./BaseModal";
  import { PillButton
    , GoldOutlineButton } from "../button/buttonSpecialized";

  export default function ConfirmModal({
    open,
    title = "Are you sure?",
    description,
    confirmLabel = "Confirm",
    confirmLoadingLabel = "Processing…",
    confirmDisabled = false,
    confirmLoading = false,
    loading = false,
    cancelLabel = "Cancel",
    onConfirm,
    onCancel,
    variant = "navy",
    image,
    icon: Icon,
    iconBgClassName = "bg-blue-50",
    iconClassName = "text-[#1B1D60]",
    iconSize = 22,
    children,
    confirmClassName = "",
    maxWidth = "max-w-md",
    modalClassName = "",
    dense = false,
  }) {
    const { present, exiting } = useAnimatedPresence(open);

    if (!present) return null;

    const imageUrl =
      typeof image === "string" ? image : image?.url || image?.src || "";

    return (
      <BaseModal
        exiting={exiting}
        onClose={onCancel}
        maxWidth={`w-[calc(100vw-24px)] ${maxWidth}`}
        className={`${dense ? "max-h-[calc(100dvh-16px)]" : "max-h-[calc(100dvh-24px)]"} overflow-y-auto ${modalClassName}`}
      >
        <div className={dense ? "px-3 py-3 sm:px-5 sm:py-5" : "px-4 py-5 sm:px-6 sm:py-6"}>
          <div className="flex min-w-0 items-start gap-3 sm:gap-4">
            {Boolean(imageUrl) && (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden shadow-sm sm:h-16 sm:w-16">
                <img
                  src={imageUrl}
                  alt=""
                  className="h-full w-full object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                {Icon && (
                  <span
                    className={`flex ${dense ? "size-9 sm:size-10" : "size-10"} shrink-0 items-center justify-center rounded-lg ${iconBgClassName}`}
                  >
                    <Icon
                      size={iconSize}
                      strokeWidth={2}
                      className={iconClassName}
                      aria-hidden="true"
                    />
                  </span>
                )}

                <h2 className={`min-w-0 break-words font-bold leading-tight text-[#1B1D60] ${dense ? "text-[15px] sm:text-[20px]" : "text-[16px] sm:text-[20px]"}`}>
                  {title}
                </h2>
              </div>

              {description && (
                <div className={`whitespace-pre-line break-words leading-[1.45] text-[#1B1D60] ${dense ? "mt-2 text-xs sm:mt-3 sm:text-[15px]" : "mt-2.5 text-[13px] sm:mt-3 sm:text-[15px]"}`}>
                  {description}
                </div>
              )}
            </div>
          </div>

          {children && (
            <div className={`${dense ? "mt-3 sm:mt-4" : "mt-4"} min-w-0`}>
              {children}
            </div>
          )}

          <div className={`flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end ${dense ? "mt-3 gap-2 sm:mt-5 sm:gap-3" : "mt-5 gap-2.5 sm:mt-6 sm:gap-3"}`}>
            {cancelLabel && (
              <GoldOutlineButton
                 size="sm"
               shape="square"
                onClick={onCancel}
              >
                {cancelLabel}
              </GoldOutlineButton>
            )}

            <PillButton
               size="sm"
               shape="square"
              onClick={onConfirm}
              isLoading={confirmLoading || loading}
              disabled={confirmDisabled || confirmLoading || loading}
              className={`w-full sm:w-auto sm:min-w-[96px] ${confirmClassName}`}
            >
              {loading || confirmLoading
                ? confirmLoadingLabel || confirmLabel
                : confirmLabel}
            </PillButton
            >
          </div>
        </div>
      </BaseModal>
    );
  }
