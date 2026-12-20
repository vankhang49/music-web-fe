import React from "react";
import { cn } from "../cn";

export const Label = ({ htmlFor, className, children, ...rest }) => (
  <label htmlFor={htmlFor} className={cn("text-sm font-semibold text-ink", className)} {...rest}>
    {children}
  </label>
);

export const FieldError = ({ className, children, ...rest }) => (
  <p role="alert" className={cn("text-xs text-down", className)} {...rest}>
    {children}
  </p>
);

export const Field = ({ label, htmlFor, error, className, children }) => (
  <div className={cn("flex flex-col gap-2", className)}>
    {label ? <Label htmlFor={htmlFor}>{label}</Label> : null}
    {children}
    {error ? <FieldError>{error}</FieldError> : null}
  </div>
);
