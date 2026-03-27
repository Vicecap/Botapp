import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useWhatsAppStatus, useBroadcast, useWhatsAppGroups } from "@/hooks/use-whatsapp";
import { Send, CheckCheck, XCircle, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { BroadcastResult } from "@workspace/api-client-react/src/generated/api.schemas";

export function BroadcastSection() {
  const { data: status } = useWhatsAppStatus();
  const isReady = status?.state === 'ready';
  const { data: groupData } = useWhatsAppGroups(isReady);
  const { mutateAsync: broadcast, isPending } = useBroadcast();
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<BroadcastResult | null>(null);

  const totalGroups = groupData?.groups?.length ?? status?.groupCount ?? 0;

  // Live counter — increments every 550 ms matching the server's 500 ms send delay
  const [sentCount, setSentCount] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isPending) {
      setSentCount(0);
      intervalRef.current = setInterval(() => {
        setSentCount(prev => {
          const next = prev + 1;
          if (totalGroups > 0 && next >= totalGroups) {
            if (intervalRef.current) clearInterval(intervalRef.current);
          }
          return next;
        });
      }, 550);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setSentCount(0);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPending, totalGroups]);

  if (!isReady) return null;

  const progress = totalGroups > 0 ? Math.min((sentCount / totalGroups) * 100, 99) : 0;

  const handleSend = async () => {
    if (!message.trim()) return;
    setResult(null);
    try {
      const res = await broadcast({ data: { message } });
      setResult(res);
      if (res.failed === 0) setMessage("");
    } catch {
      // Error handled by hook toast
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="mt-8 space-y-8"
    >
      <Card className="border-0 shadow-2xl bg-white/90 dark:bg-card/90 backdrop-blur-xl overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-accent" />
        <CardHeader className="pb-4">
          <CardTitle className="text-2xl flex items-center gap-2">
            <Send className="w-6 h-6 text-primary" />
            New Broadcast
          </CardTitle>
          <CardDescription className="text-base">
            Compose a message to send to all your connected groups instantly.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="space-y-3">
            <Label htmlFor="message" className="text-base font-semibold">Message Content</Label>
            <Textarea
              id="message"
              placeholder={"Type your broadcast message here...\n\nFormatting tips:\n*bold*\n_italic_\n~strikethrough~"}
              className="min-h-[180px] resize-y text-base p-5 rounded-2xl border-2 focus-visible:ring-primary/20 focus-visible:border-primary transition-all bg-background/50"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={isPending}
            />
            <div className="flex justify-end">
              <span className="text-xs text-muted-foreground font-medium">
                {message.length} characters
              </span>
            </div>
          </div>

          <Button
            className="w-full h-14 text-lg font-bold rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all hover:-translate-y-0.5 active:translate-y-0"
            size="lg"
            onClick={handleSend}
            disabled={!message.trim() || isPending}
          >
            {isPending ? (
              <>
                <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                {totalGroups > 0
                  ? `Sending ${sentCount} of ${totalGroups}...`
                  : "Broadcasting..."}
              </>
            ) : (
              <>
                <Send className="w-5 h-5 mr-2" />
                {totalGroups > 0 ? `Send to All ${totalGroups} Groups` : "Send to All Groups"}
              </>
            )}
          </Button>

          {/* Progress bar — only shown while broadcasting */}
          <AnimatePresence>
            {isPending && totalGroups > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-muted-foreground font-medium">
                    <span>Sending messages…</span>
                    <span>{sentCount} / {totalGroups}</span>
                  </div>
                  <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-primary rounded-full"
                      animate={{ width: `${progress}%` }}
                      transition={{ ease: "linear", duration: 0.5 }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground text-center">
                    Each message sends with a short delay to avoid spam filters
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, height: 0, scale: 0.95 }}
            animate={{ opacity: 1, height: 'auto', scale: 1 }}
            exit={{ opacity: 0, height: 0, scale: 0.95 }}
            className="overflow-hidden"
          >
            <Card className="border-2 border-border shadow-xl">
              <CardHeader className="bg-muted/30 pb-4 border-b">
                <CardTitle className="flex justify-between items-center text-xl">
                  <span>Broadcast Results</span>
                  <div className="flex gap-4 text-sm font-medium">
                    <span className="text-primary flex items-center gap-1.5 bg-primary/10 px-3 py-1 rounded-full">
                      <CheckCheck className="w-4 h-4" /> {result.sent} Sent
                    </span>
                    {result.failed > 0 && (
                      <span className="text-destructive flex items-center gap-1.5 bg-destructive/10 px-3 py-1 rounded-full">
                        <XCircle className="w-4 h-4" /> {result.failed} Failed
                      </span>
                    )}
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-muted-foreground uppercase bg-muted/20">
                      <tr>
                        <th className="px-6 py-4 font-semibold">Group Name</th>
                        <th className="px-6 py-4 font-semibold text-center">Status</th>
                        <th className="px-6 py-4 font-semibold text-center">Delivered</th>
                        <th className="px-6 py-4 font-semibold">Error</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {result.results.map((item, i) => (
                        <motion.tr
                          key={item.groupId}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.03 }}
                          className="hover:bg-muted/10 transition-colors"
                        >
                          <td className="px-6 py-4 font-medium text-foreground">{item.groupName}</td>
                          <td className="px-6 py-4 text-center">
                            {item.success ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                                Sent
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-destructive/10 text-destructive">
                                Failed
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 flex justify-center">
                            {item.success ? (
                              item.acked
                                ? <CheckCheck className="w-5 h-5 text-primary" />
                                : <span className="text-muted-foreground text-xs italic">Pending</span>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-xs text-destructive max-w-[200px] truncate">
                            {item.error || "-"}
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
