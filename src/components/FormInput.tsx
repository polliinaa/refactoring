import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

const baseClassName = "w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black";

type FormInputProps = InputHTMLAttributes<HTMLInputElement> & { className?: string };
type FormTextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { className?: string };
type FormSelectProps = SelectHTMLAttributes<HTMLSelectElement> & { className?: string };

export function FormInput({ className = "", ...props }: FormInputProps) {
  return <input {...props} className={`${baseClassName} ${className}`} />;
}

export function FormTextarea({ className = "", ...props }: FormTextareaProps) {
  return <textarea {...props} className={`${baseClassName} ${className}`} />;
}

export function FormSelect({ className = "", ...props }: FormSelectProps) {
  return <select {...props} className={`${baseClassName} ${className}`} />;
}
