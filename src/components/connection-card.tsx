import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "./status-badge";
import { useWhatsAppStatus, useDisconnect, useReconnect } from "@/hooks/use-whatsapp";
import { QrCode, Smartphone, LogOut, Users, Loader2, RefreshCw, XCircle, Phone, KeyRound } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetWhatsappStatusQueryKey } from "@workspace/api-client-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";

function usePairPhone() {
  return useMutation({
    mutationFn: async (phoneNumber: string) => {
      const res = await fetch("/api/whatsapp/pair-phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to start phone pairing");
      return data as { started: boolean };
    },
  });
}

export function ConnectionCard() {
  const { data: status, isLoading, refetch } = useWhatsAppStatus();
  const { mutate: disconnect, isPending: isDisconnecting } = useDisconnect();
  const { mutate: reconnect, isPending: isReconnecting } = useReconnect();
  const { mutate: pairPhone, isPending: isPairing, isSuccess: pairStarted, error: pairingError, reset: resetPairing } = usePairPhone();
  const queryClient = useQueryClient();
  const [phoneInput, setPhoneInput] = useState("");
  const [loginMode, setLoginMode] = useState<"qr" | "phone">("phone");

  const handlePairPhone = () => {
    pairPhone(phoneInput, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWhatsappStatusQueryKey() });
        refetch();
      },
    });
  };

  const showPairingSpinner = pairStarted && (status?.state === "initializing" || status?.state === "qr_ready");

  return (
    <Card className="overflow-hidden border-0 shadow-xl bg-white/80 dark:bg-card/80 backdrop-blur-xl">
      <CardHeader className="border-b border-border/50 pb-6 bg-gradient-to-br from-primary/5 to-transparent">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <CardTitle className="text-2xl flex items-center gap-2">
              <Smartphone className="w-6 h-6 text-primary" />
              WhatsApp Connection
            </CardTitle>
            <CardDescription className="text-base mt-1">
              Connect your account to broadcast messages
            </CardDescription>
          </div>
          <StatusBadge state={status?.state} />
        </div>
      </CardHeader>
      
      <CardContent className="p-6">
        <AnimatePresence mode="wait">

          {/* Waiting for pairing code after phone submission */}
          {showPairingSpinner ? (
            <motion.div
              key="pairing-wait"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-12 text-muted-foreground"
            >
              <Loader2 className="w-12 h-12 animate-spin text-primary/50 mb-4" />
              <p className="text-lg font-medium animate-pulse">Requesting your pairing code...</p>
              <p className="text-sm mt-2 opacity-70">This takes 15–30 seconds</p>
            </motion.div>

          ) : isLoading || status?.state === 'initializing' || status?.state === 'authenticated' ? (
            <motion.div 
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-12 text-muted-foreground"
            >
              <Loader2 className="w-12 h-12 animate-spin text-primary/50 mb-4" />
              <p className="text-lg font-medium animate-pulse">
                {status?.state === 'authenticated' ? 'Finalizing connection...' : 'Starting WhatsApp Engine...'}
              </p>
              <p className="text-sm mt-2 opacity-70">This usually takes 15–30 seconds</p>
              <Button
                variant="ghost"
                size="sm"
                className="mt-4 text-muted-foreground"
                onClick={() => {
                  queryClient.invalidateQueries({ queryKey: getGetWhatsappStatusQueryKey() });
                  refetch();
                }}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Check again
              </Button>
            </motion.div>

          ) : status?.state === 'pairing' ? (
            <motion.div
              key="pairing-code"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center py-4 w-full max-w-sm mx-auto space-y-4"
            >
              <KeyRound className="w-10 h-10 text-primary" />
              <h3 className="text-lg font-bold text-foreground">Enter this code in WhatsApp</h3>
              <div className="bg-primary/10 border-2 border-primary/30 rounded-2xl py-6 px-8 w-full text-center">
                <p className="text-4xl font-mono font-bold tracking-[0.3em] text-primary select-all">
                  {status.pairingCode}
                </p>
              </div>
              <ol className="text-muted-foreground text-sm space-y-1.5 list-decimal list-inside bg-muted/30 p-4 rounded-xl text-left w-full">
                <li>Open WhatsApp on your phone</li>
                <li>Go to <span className="font-semibold text-foreground">Settings → Linked Devices</span></li>
                <li>Tap <span className="font-semibold text-foreground">Link a Device</span></li>
                <li>Tap <span className="font-semibold text-foreground">Link with phone number instead</span></li>
                <li>Enter the code above</li>
              </ol>
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() => {
                  resetPairing();
                  setPhoneInput("");
                  queryClient.invalidateQueries({ queryKey: getGetWhatsappStatusQueryKey() });
                  refetch();
                }}
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Try a different number
              </Button>
            </motion.div>

          ) : status?.state === 'qr_ready' ? (
            <motion.div
              key="qr-ready"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center py-4"
            >
              {/* Mode toggle */}
              <div className="flex rounded-xl overflow-hidden border border-border mb-6 w-full max-w-xs">
                <button
                  onClick={() => { setLoginMode("phone"); resetPairing(); }}
                  className={`flex-1 py-2 text-sm font-medium flex items-center justify-center gap-1.5 transition-colors ${loginMode === "phone" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
                >
                  <Phone className="w-3.5 h-3.5" /> Phone Number
                </button>
                <button
                  onClick={() => { setLoginMode("qr"); resetPairing(); }}
                  className={`flex-1 py-2 text-sm font-medium flex items-center justify-center gap-1.5 transition-colors ${loginMode === "qr" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
                >
                  <QrCode className="w-3.5 h-3.5" /> QR Code
                </button>
              </div>

              {loginMode === "phone" ? (
                <div className="w-full max-w-sm space-y-4">
                  <div className="text-center mb-2">
                    <KeyRound className="w-10 h-10 text-primary mx-auto mb-2" />
                    <h3 className="text-lg font-bold text-foreground">Link with Phone Number</h3>
                    <p className="text-sm text-muted-foreground mt-1">Enter the phone number registered to your WhatsApp account</p>
                  </div>
                  <Input
                    type="tel"
                    placeholder="e.g. +263 71 766 3378"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && !isPairing && phoneInput.trim() && handlePairPhone()}
                    className="h-12 rounded-xl text-center text-lg tracking-wide"
                  />
                  <p className="text-xs text-muted-foreground text-center -mt-2">
                    Include your country code (e.g. +263 for Zimbabwe). Must exactly match the number on your WhatsApp account.
                  </p>
                  {pairingError && (
                    <p className="text-destructive text-sm text-center">{(pairingError as Error).message}</p>
                  )}
                  <Button
                    className="w-full h-12 rounded-xl"
                    disabled={isPairing || !phoneInput.trim()}
                    onClick={handlePairPhone}
                  >
                    {isPairing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Phone className="w-4 h-4 mr-2" />}
                    {isPairing ? "Starting..." : "Get Pairing Code"}
                  </Button>
                </div>
              ) : (
                status?.qrCode ? (
                  <div className="flex flex-col items-center">
                    <div className="relative p-4 bg-white rounded-3xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.1)] border border-border/50 mb-6">
                      <div className="absolute inset-0 rounded-3xl border-4 border-primary/20 animate-pulse pointer-events-none" />
                      <img
                        src={status.qrCode}
                        alt="WhatsApp QR Code"
                        className="w-64 h-64 object-contain rounded-xl"
                      />
                    </div>
                    <h3 className="text-xl font-bold text-foreground mb-2 flex items-center gap-2">
                      <QrCode className="w-5 h-5 text-primary" />
                      Scan to Link Device
                    </h3>
                    <ol className="text-muted-foreground text-sm space-y-2 list-decimal list-inside bg-muted/30 p-4 rounded-xl">
                      <li>Open WhatsApp on your phone</li>
                      <li>Tap Menu <span className="font-bold">⋮</span> or Settings <span className="font-bold">⚙</span></li>
                      <li>Tap <span className="font-semibold text-foreground">Linked Devices</span></li>
                      <li>Tap <span className="font-semibold text-foreground">Link a Device</span> and scan</li>
                    </ol>
                  </div>
                ) : (
                  <Loader2 className="w-8 h-8 animate-spin text-primary/50" />
                )
              )}
            </motion.div>

          ) : status?.state === 'ready' ? (
            <motion.div 
              key="ready"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col md:flex-row justify-between items-center gap-6 py-4"
            >
              <div className="flex items-center gap-6 w-full">
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center shrink-0 border-4 border-white shadow-lg">
                  <Smartphone className="w-10 h-10 text-primary" />
                </div>
                <div className="space-y-1 w-full">
                  <h3 className="text-2xl font-bold text-foreground truncate">
                    {status.name || "Connected Account"}
                  </h3>
                  <div className="flex flex-wrap items-center gap-4 text-muted-foreground text-sm">
                    {status.phoneNumber && (
                      <span className="font-medium bg-muted px-2.5 py-1 rounded-md">
                        +{status.phoneNumber}
                      </span>
                    )}
                    {status.groupCount !== undefined && (
                      <span className="flex items-center gap-1.5 bg-primary/10 text-primary-foreground text-primary px-2.5 py-1 rounded-md font-medium">
                        <Users className="w-4 h-4" />
                        {status.groupCount} Groups Detected
                      </span>
                    )}
                  </div>
                </div>
              </div>
              
              <Button 
                variant="outline" 
                className="w-full md:w-auto text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/20 h-12 px-6 rounded-xl"
                onClick={() => disconnect()}
                disabled={isDisconnecting}
              >
                {isDisconnecting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <LogOut className="w-4 h-4 mr-2" />}
                Disconnect
              </Button>
            </motion.div>

          ) : (
            <motion.div 
              key="disconnected"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center py-12 text-muted-foreground text-center"
            >
              <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-4">
                <XCircle className="w-10 h-10 text-muted-foreground/50" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">Bot Offline</h3>
              <p className="max-w-sm mb-6">The WhatsApp engine failed to start. Click below to try again.</p>
              <Button
                onClick={() => {
                  reconnect(undefined, {
                    onSuccess: () => {
                      setTimeout(() => {
                        queryClient.invalidateQueries({ queryKey: getGetWhatsappStatusQueryKey() });
                        refetch();
                      }, 3000);
                    }
                  });
                }}
                disabled={isReconnecting}
                className="rounded-xl px-8"
              >
                {isReconnecting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                {isReconnecting ? "Starting..." : "Try Again"}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
