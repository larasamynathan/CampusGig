import * as React from "react";
import { cn } from "../../lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, leftIcon, rightIcon, ...props }, ref) => {
    return (
      <div className="form-group">
        {label && <label className="label">{label}</label>}
        <div className="relative">
          {leftIcon && (
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6E5A72]">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            className={cn(
              "input",
              leftIcon && "pl-9",
              rightIcon && "pr-9",
              error && "input-error",
              className
            )}
            {...props}
          />
          {rightIcon && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E5A72]">
              {rightIcon}
            </span>
          )}
        </div>
        {error && <p className="error-msg">{error}</p>}
        {hint && !error && <p className="help-text">{hint}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";
