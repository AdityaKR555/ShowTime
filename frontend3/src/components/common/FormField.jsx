import { Label } from "@/components/ui/label";

// Label + input + error message. Wrap any input in this.
export default function FormField({ label, htmlFor, error, hint, required, children, className }) {
  return (
    <div className={`grid gap-1.5 ${className || ""}`}>
      {label && (
        <Label htmlFor={htmlFor}>
          {label}
          {required && <span className="text-destructive">*</span>}
        </Label>
      )}
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p className="text-xs font-medium text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
