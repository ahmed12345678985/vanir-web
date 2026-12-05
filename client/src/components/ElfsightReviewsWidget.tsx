import { useEffect, useRef } from "react";

const ELFSIGHT_SCRIPT_SRC = "https://elfsightcdn.com/platform.js";
const ELFSIGHT_APP_ID = "elfsight-app-df42542c-855f-4ef8-9181-fa411d88657e";

export function ElfsightReviewsWidget({ className = "" }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const loadScript = () => {
      const existing = document.querySelector(`script[src="${ELFSIGHT_SCRIPT_SRC}"]`);
      if (!existing) {
        const script = document.createElement("script");
        script.src = ELFSIGHT_SCRIPT_SRC;
        script.async = true;
        document.body.appendChild(script);
      }
    };

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            loadScript();
            observer.disconnect();
          }
        },
        { rootMargin: "400px" }
      );
      observer.observe(el);
      return () => observer.disconnect();
    } else {
      loadScript();
    }
  }, []);

  return (
    <div ref={containerRef} className={`w-full rounded-2xl bg-[#0d1117]/90 border border-white/10 p-4 sm:p-6 ${className}`}>
      <div className={ELFSIGHT_APP_ID} data-elfsight-app-lazy />
    </div>
  );
}

export default ElfsightReviewsWidget;
