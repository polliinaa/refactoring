import type { ButtonHTMLAttributes } from "react";

type FormButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary";
};

export default function FormButton({
  variant = "primary",
  className = "",
  ...props
}: FormButtonProps) {
  const variantClassName = variant === "primary"
    ? "bg-black text-white hover:bg-gray-900 disabled:opacity-50"
    : "bg-gray-300 hover:bg-gray-400";

  return (
    <button
      {...props}
      className={`px-4 py-2 rounded-lg transition ${variantClassName} ${className}`}
    />
  );
}
