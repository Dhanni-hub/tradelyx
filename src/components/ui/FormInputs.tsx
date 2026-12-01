import React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  rightElement?: React.ReactNode;
}

export function GlassInput({
  label,
  error,
  hint,
  rightElement,
  id,
  className = "",
  ...props
}: InputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-[#F4F6FA]">
          {label}
          {props.required && <span className="text-[#DC6868] ml-1" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          className={`input-glass w-full ${rightElement ? "pr-16" : ""} ${error ? "border-[rgba(220,104,104,0.5)] focus:border-[rgba(220,104,104,0.7)]" : ""} ${className}`}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          {...props}
        />
        {rightElement && <span className="absolute inset-y-0 right-3 flex items-center">{rightElement}</span>}
      </div>
      {hint && !error && (
        <p id={`${inputId}-hint`} className="text-xs text-[#AAB6C7]">{hint}</p>
      )}
      {error && (
        <p id={`${inputId}-error`} role="alert" className="text-xs text-[#DC6868]">{error}</p>
      )}
    </div>
  );
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function GlassTextarea({
  label,
  error,
  hint,
  id,
  className = "",
  ...props
}: TextareaProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-[#F4F6FA]">
          {label}
          {props.required && <span className="text-[#DC6868] ml-1" aria-hidden="true">*</span>}
        </label>
      )}
      <textarea
        id={inputId}
        className={`input-glass w-full resize-y min-h-[100px] ${error ? "border-[rgba(220,104,104,0.5)]" : ""} ${className}`}
        aria-invalid={error ? "true" : undefined}
        {...props}
      />
      {hint && !error && (
        <p className="text-xs text-[#AAB6C7]">{hint}</p>
      )}
      {error && (
        <p role="alert" className="text-xs text-[#DC6868]">{error}</p>
      )}
    </div>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: { value: string; label: string }[];
  placeholder?: string;
}

export function GlassSelect({
  label,
  error,
  hint,
  id,
  options,
  placeholder,
  className = "",
  ...props
}: SelectProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-[#F4F6FA]">
          {label}
        </label>
      )}
      <select
        id={inputId}
        className={`input-glass w-full cursor-pointer ${error ? "border-[rgba(220,104,104,0.5)]" : ""} ${className}`}
        style={{ colorScheme: "dark" }}
        {...props}
      >
        {placeholder && <option value="" disabled>{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      {hint && !error && <p className="text-xs text-[#AAB6C7]">{hint}</p>}
      {error && <p role="alert" className="text-xs text-[#DC6868]">{error}</p>}
    </div>
  );
}
