// src/components/Reveal.jsx
// Fade + slide-up khi phần tử cuộn vào viewport (chạy 1 lần, nhẹ, tôn trọng reduced-motion).
import { useEffect, useRef, useState } from "react";

const shouldSkipReveal = () =>
  typeof window === "undefined" ||
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
  typeof IntersectionObserver === "undefined";

export default function Reveal({
  as: Tag = "div",
  className = "",
  delay = 0,
  children,
  ...rest
}) {
  const ref = useRef(null);
  const [shown, setShown] = useState(shouldSkipReveal);

  useEffect(() => {
    if (shown) return undefined;
    const el = ref.current;
    if (!el) return undefined;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);

  return (
    <Tag
      ref={ref}
      className={`reveal ${shown ? "is-visible" : ""} ${className}`.trim()}
      style={{ transitionDelay: shown ? `${delay}ms` : "0ms" }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
