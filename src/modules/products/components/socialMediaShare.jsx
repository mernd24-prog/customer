
import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { GoldOutlineButton } from "../../../components/ui/button/buttonSpecialized";

export default function ShareProductPopover({ shareUrl }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        shareUrl || window.location.href
      );

      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      console.error("Unable to copy product link");
    }
  };

  return (
    <div className="absolute right-0 top-full z-50 mt-2">
      <GoldOutlineButton
        size="sm"
        onClick={handleCopy}
        leftIcon={copied ? <Check size={15} /> : <Copy size={15} />}
        className="min-w-[132px] shadow-md"
      >
        {copied ? "Copied!" : "Copy Link"}
      </GoldOutlineButton>
    </div>
  );
}
