"use client";
import React, { useRef } from "react";
import { useLiquidGlass } from "@/lib/useLiquidGlass";

// Frosted pill (.glass-material in globals.css) with the liquid-glass refraction effect on top.
interface LiquidGlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  glassOptions?: Record<string, unknown>;
}

export default function LiquidGlassButton({ children, className = "", glassOptions, type = "button", ...props }: LiquidGlassButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  useLiquidGlass(buttonRef, glassOptions);

  return (
    <button ref={buttonRef} type={type} className={`glass-material relative z-10 transition-transform active:scale-95 ${className}`} {...props}>
      {children}
    </button>
  );
}
