"use client";

import { useEffect } from "react";

export default function ThemeScript() {
  useEffect(() => {
    // Run immediately on mount
    const stored = localStorage.getItem("theme");
    const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = stored === "dark" || (!stored && systemPrefersDark) ? "dark" : "light";
    
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  return null;
}
