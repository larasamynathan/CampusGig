import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";
import { cn } from "../../lib/utils";

const config = {
  success: { cls: "alert-success", Icon: CheckCircle2 },
  error: { cls: "alert-error", Icon: AlertCircle },
  info: { cls: "alert-info", Icon: Info },
  warning: { cls: "alert-warning", Icon: AlertTriangle },
} as const;

export interface AlertProps {
  type?: keyof typeof config;
  message: string;
  onClose?: () => void;
  className?: string;
}

export function Alert({ type = "info", message, onClose, className }: AlertProps) {
  const { cls, Icon } = config[type];
  return (
    <div className={cn("alert", cls, "relative", className)}>
      <Icon className="w-4 h-4 shrink-0 mt-0.5" />
      <span className="flex-1 text-sm">{message}</span>
      {onClose && (
        <button onClick={onClose} className="p-0.5 rounded hover:opacity-70">
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
