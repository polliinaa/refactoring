import type { InputHTMLAttributes } from "react";

export const formFieldClassName = "w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black";

type FormInputProps = InputHTMLAttributes<HTMLInputElement> & { className?: string };

export function FormInput({ className = "", ...props }: FormInputProps) {
  return <input {...props} className={`${formFieldClassName} ${className}`} />;
}
