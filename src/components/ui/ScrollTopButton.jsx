import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
import DynamicButton from "./button/button.jsx";

export default function ScrollTopButton() {
  const [visible, setVisible] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);

  useEffect(() => {
    let ticking = false;

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setVisible(window.scrollY > 300);
          ticking = false;
        });

        ticking = true;
      }
    };

    const onChatStateChange = (e) => {
      setIsChatOpen(Boolean(e.detail?.isOpen));
    };

    onScroll();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("ai-chat-toggle", onChatStateChange);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("ai-chat-toggle", onChatStateChange);
    };
  }, []);

  if (!visible || isChatOpen) return null;

  return (
    <DynamicButton
      variant="secondary"
      shape="circle"
      aria-label="Scroll to Top"
      title="Scroll to Top"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className="fixed bottom-[66px] sm:bottom-[76px] md:bottom-[84px] right-4 sm:right-6 z-40 flex h-11 w-11 min-h-[44px] min-w-[44px] sm:h-12 sm:w-12 sm:min-h-[48px] sm:min-w-[48px] items-center justify-center p-0 shadow-[0_4px_14px_0_rgba(0,0,0,0.12)] transition-transform duration-200 active:scale-95"
    >
      <ArrowUp className="h-5 w-5 sm:h-5.5 sm:w-5.5 shrink-0" />
    </DynamicButton>
  );
}