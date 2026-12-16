"use client";

import { useState } from "react";

import { OtpInput } from "@/registry/motion/otp-input";
import type { OtpStatus } from "@/registry/motion/otp-input";

const DEMO_CODE = "123456";

export const OtpInputDemo = () => {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<OtpStatus>("idle");

  const handleComplete = (value: string) => {
    setStatus(value === DEMO_CODE ? "success" : "error");
  };

  const handleChange = (value: string) => {
    setCode(value);
    if (status !== "idle") {
      setStatus("idle");
    }
  };

  return (
    <div className="border-border/60 bg-muted/50 flex w-full max-w-sm flex-col gap-3 rounded-[14px] border p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">Two-factor verification</p>
          <p className="text-muted-foreground text-xs">
            Enter <span className="font-mono font-medium">123456</span> to
            verify
          </p>
        </div>
        {code.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setCode("");
              setStatus("idle");
            }}
            className="text-muted-foreground hover:text-foreground text-xs font-medium transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      <div className="flex justify-center py-2">
        <OtpInput
          value={code}
          onValueChange={handleChange}
          onComplete={handleComplete}
          status={status}
        />
      </div>

      <p className="text-muted-foreground text-center text-xs">
        {status === "success" && "Code verified."}
        {status === "error" && "Invalid code. Try 123456."}
        {status === "idle" && "Supports paste and SMS one-time-code autofill"}
      </p>
    </div>
  );
};
