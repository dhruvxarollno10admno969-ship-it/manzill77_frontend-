import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Reset scroll on page navigation (but keep #hash links working).
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);

  return null;
}
