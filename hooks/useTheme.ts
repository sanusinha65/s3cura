"use client";

import { useState, useEffect } from "react";

export function useTheme() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    
    // Check localStorage first, then system preference
    const stored = localStorage.getItem("theme");
    const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    
    const initialTheme = stored === "dark" || (!stored && systemPrefersDark) ? "dark" : "light";
    setTheme(initialTheme);
    
    // Apply theme to html element
    const html = document.documentElement;
    if (initialTheme === "dark") {
      html.classList.add("dark");
      html.classList.remove("light");
    } else {
      html.classList.remove("dark");
      html.classList.add("light");
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    
    try {
      localStorage.setItem("theme", newTheme);
      
      // Apply theme immediately
      const html = document.documentElement;
      if (newTheme === "dark") {
        html.classList.add("dark");
        html.classList.remove("light");
      } else {
        html.classList.remove("dark");
        html.classList.add("light");
      }
      
      console.log("Theme toggled to:", newTheme, "HTML classes:", html.className);
    } catch (error) {
      console.error("Error toggling theme:", error);
    }
  };

  return { theme, toggleTheme, mounted };
}
