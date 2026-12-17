import { useEffect } from "react";
import { NOTIFICATION_MESSAGE_DURATION_MS } from "../constants";

type FieldErrorProps = {
  message: string;
  visible: boolean;
  onHide?: () => void;
};

export default function FieldError({ message, visible, onHide }: FieldErrorProps) {
  useEffect(() => {
    if (visible && onHide) {
      const timer = setTimeout(() => {
        onHide();
      }, NOTIFICATION_MESSAGE_DURATION_MS);
      
      return () => clearTimeout(timer);
    }
  }, [visible, onHide]);

  if (!visible || !message) return null;

  return (
    <div className="text-red-500 text-sm mt-1 animate-fade-in">
      {message}
    </div>
  );
}
