"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { clearAuth } from "@/store/authSlice";
import { selectChat } from "@/store/canvasSlice";

interface UserMenuProps {
  /** Wrapper positioning classes. Defaults to the floating top-right placement. */
  className?: string;
  /** Vertical position of the dropdown relative to the trigger. */
  menuPosition?: "top" | "bottom";
}

export default function UserMenu({
  className = "absolute top-2 sm:top-4 right-2 sm:right-4 z-50",
  menuPosition = "bottom",
}: UserMenuProps = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const email = useAppSelector((state) => state.auth.email);
  const dispatch = useAppDispatch();
  const router = useRouter();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleLogout = () => {
    // Clear the persisted active conversation so it doesn't leak to the next user.
    dispatch(selectChat(null));
    dispatch(clearAuth());
    router.push("/login");
  };

  // Get initials from email for avatar
  const getInitials = (email: string | null) => {
    if (!email) return "U";
    const parts = email.split("@")[0];
    if (parts.length >= 2) {
      return parts.substring(0, 2).toUpperCase();
    }
    return parts.charAt(0).toUpperCase();
  };

  return (
    <div className={className} ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 transition-colors border-2 border-zinc-300 dark:border-zinc-600"
        aria-label="User menu"
      >
        <span className="text-xs sm:text-sm font-medium text-zinc-700 dark:text-zinc-200">
          {getInitials(email)}
        </span>
      </button>

      {isOpen && (
        <div
          className={`absolute left-0 w-40 sm:w-48 bg-white dark:bg-zinc-800 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 overflow-hidden z-50 ${
            menuPosition === "top" ? "bottom-full mb-2" : "mt-2"
          }`}
        >
          <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-700">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
              {email || "User"}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
}
