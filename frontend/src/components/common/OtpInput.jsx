import { useRef } from "react";
import { cn } from "@/lib/utils";

// Six boxes for a one-time password. Supports typing, backspace, arrow keys and pasting.
export default function OtpInput({ value, onChange, disabled, hasError }) {
  const refs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, index) => value[index] || "");

  const focusBox = (index) => refs.current[Math.max(0, Math.min(5, index))]?.focus();

  const handleChange = (index, text) => {
    const clean = text.replace(/\D/g, "");
    if (!clean) return;
    const next = digits.slice();
    // Typing several digits at once (autofill) fills the following boxes.
    clean.split("").forEach((digit, offset) => {
      if (index + offset < 6) next[index + offset] = digit;
    });
    onChange(next.join(""));
    focusBox(index + clean.length);
  };

  const handleKeyDown = (index, event) => {
    if (event.key === "Backspace") {
      event.preventDefault();
      const next = digits.slice();
      if (next[index]) {
        next[index] = "";
        onChange(next.join(""));
      } else if (index > 0) {
        next[index - 1] = "";
        onChange(next.join(""));
        focusBox(index - 1);
      }
    } else if (event.key === "ArrowLeft") {
      focusBox(index - 1);
    } else if (event.key === "ArrowRight") {
      focusBox(index + 1);
    }
  };

  const handlePaste = (event) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    onChange(pasted);
    focusBox(pasted.length);
  };

  return (
    <div className="flex justify-between gap-2" onPaste={handlePaste}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => (refs.current[index] = element)}
          value={digit}
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${index + 1}`}
          disabled={disabled}
          aria-invalid={hasError}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onFocus={(event) => event.target.select()}
          className={cn(
            "h-13 w-full min-w-0 rounded-xl border border-input bg-card/50 text-center font-display text-2xl font-semibold outline-none transition-shadow",
            "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-50",
            hasError && "border-destructive"
          )}
        />
      ))}
    </div>
  );
}
