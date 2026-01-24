"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { setAuth } from "@/store/authSlice";
import Loader from "../Loader/Loader";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const [isChecking, setIsChecking] = useState(true);
  const hasCheckedRef = useRef(false);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const token = useAppSelector((state) => state.auth.token);
  const router = useRouter();
  const dispatch = useAppDispatch();

  // Check localStorage and restore auth state if needed
  useEffect(() => {
    if (hasCheckedRef.current) {
      // If already checked, but user is now authenticated, stop checking
      if (isAuthenticated && token) {
        setTimeout(() => {
          setIsChecking(false);
        }, 0);
      }
      return;
    }
    hasCheckedRef.current = true;

    const checkLocalStorage = () => {
      try {
        // Only check localStorage in browser environment
        if (typeof window !== "undefined" && window.localStorage) {
          const storedAuth = localStorage.getItem("auth");
          if (storedAuth) {
            const authState = JSON.parse(storedAuth);
            
            // If we have auth data in localStorage but not in Redux, restore it
            if (authState?.token && authState?.isAuthenticated && !isAuthenticated) {
              dispatch(setAuth({
                token: authState.token,
                userId: authState.userId || "",
                email: authState.email || "",
              }));
            }
          }
        }
      } catch (error) {
        // Ignore parsing errors or localStorage access errors
        console.warn("Error checking localStorage:", error);
      }
      
      // Use setTimeout to avoid synchronous setState
      setTimeout(() => {
        setIsChecking(false);
      }, 0);
    };

    // Small delay to ensure Redux store is ready
    const timeout = setTimeout(checkLocalStorage, 50);
    
    return () => clearTimeout(timeout);
  }, [dispatch, isAuthenticated, token]);

  // Stop checking if user becomes authenticated
  useEffect(() => {
    if (isAuthenticated && token && isChecking) {
      setTimeout(() => {
        setIsChecking(false);
      }, 0);
    }
  }, [isAuthenticated, token, isChecking]);

  useEffect(() => {
    // Only redirect if we've finished checking and user is not authenticated
    if (!isChecking && !isAuthenticated && !token) {
      router.push("/login");
    }
  }, [isChecking, isAuthenticated, token, router]);

  // Show loading state instead of null to prevent black screen
  if (isChecking) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <Loader />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}
