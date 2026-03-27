import { Badge } from "@/components/ui/badge";
import { Loader2, QrCode, CheckCircle2, XCircle, KeyRound } from "lucide-react";
import { motion } from "framer-motion";

type AnyState = string | undefined;

export function StatusBadge({ state }: { state?: AnyState }) {
  if (!state) return null;

  const config: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
    initializing: {
      label: "Starting Engine",
      color: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800",
      icon: <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
    },
    qr_ready: {
      label: "Awaiting Scan",
      color: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
      icon: <QrCode className="w-3.5 h-3.5 mr-1.5 animate-pulse" />
    },
    pairing: {
      label: "Enter Pairing Code",
      color: "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800",
      icon: <KeyRound className="w-3.5 h-3.5 mr-1.5 animate-pulse" />
    },
    authenticated: {
      label: "Authenticating",
      color: "bg-primary/20 text-primary border-primary/30",
      icon: <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
    },
    ready: {
      label: "Connected & Ready",
      color: "bg-primary/10 text-primary border-primary/20 shadow-[0_0_15px_rgba(37,211,102,0.3)]",
      icon: <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
    },
    disconnected: {
      label: "Disconnected",
      color: "bg-muted text-muted-foreground border-border",
      icon: <XCircle className="w-3.5 h-3.5 mr-1.5" />
    }
  };

  const current = config[state];
  if (!current) return null;

  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
    >
      <Badge variant="outline" className={`px-3 py-1 font-medium text-sm transition-colors duration-300 ${current.color}`}>
        {current.icon}
        {current.label}
      </Badge>
    </motion.div>
  );
}
