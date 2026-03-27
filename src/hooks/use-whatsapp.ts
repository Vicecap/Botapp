import { 
  useGetWhatsappStatus, 
  useGetWhatsappGroups, 
  useBroadcastMessage, 
  useDisconnectWhatsapp,
  getGetWhatsappStatusQueryKey,
  getGetWhatsappGroupsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

// Wrapper hook to add intelligent polling
export function useWhatsAppStatus() {
  return useGetWhatsappStatus({
    query: {
      refetchInterval: (query) => {
        const state = query.state?.data?.state;
        // Poll quickly when initializing, waiting for QR scan, or waiting for pairing code entry
        if (state === 'initializing' || state === 'qr_ready' || state === 'pairing' || state === 'authenticated') {
          return 3000;
        }
        // Poll slower when connected or disconnected
        return 10000;
      },
      retry: 2,
    }
  });
}

// Wrapper hook to only fetch cached groups when ready (no live WA query)
export function useWhatsAppGroups(isReady: boolean) {
  return useGetWhatsappGroups({
    query: {
      enabled: isReady,
      staleTime: Infinity, // Never auto-refetch — groups only update on explicit refresh
    }
  });
}

// Manually trigger a group load from WhatsApp (user-initiated only)
export function useRefreshGroups() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/whatsapp/groups/refresh", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load groups");
      return data as { groups: Array<{ id: string; name: string; participantCount: number }> };
    },
    onSuccess: (data) => {
      queryClient.setQueryData(getGetWhatsappGroupsQueryKey(), data);
      toast({ title: "Groups loaded", description: `${data.groups.length} groups ready for broadcast.` });
    },
    onError: (err: any) => {
      toast({ title: "Failed to load groups", description: err.message, variant: "destructive" });
    },
  });
}

// Wrapper for broadcasting with cache invalidation
export function useBroadcast() {
  const { toast } = useToast();
  
  return useBroadcastMessage({
    mutation: {
      onSuccess: (data) => {
        if (data.failed > 0) {
          toast({
            title: "Broadcast Complete with Errors",
            description: `Sent to ${data.sent} groups. Failed for ${data.failed} groups.`,
            variant: "destructive",
          });
        } else {
          toast({
            title: "Broadcast Successful",
            description: `Message sent to all ${data.sent} groups!`,
          });
        }
      },
      onError: (error: any) => {
        toast({
          title: "Broadcast Failed",
          description: error.message || "An unexpected error occurred.",
          variant: "destructive",
        });
      }
    }
  });
}

export interface GroupLink { number: number; name: string; link: string; }

// Fetch invite links for all cached groups (user-triggered, ~200ms per group)
export function useGroupLinks() {
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (): Promise<GroupLink[]> => {
      const res = await fetch("/api/whatsapp/groups/links", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to fetch group links");
      return data.links as GroupLink[];
    },
    onError: (err: any) => {
      toast({ title: "Failed to fetch links", description: err.message, variant: "destructive" });
    },
  });
}

// Reconnect hook - triggers a fresh WhatsApp initialization
export function useReconnect() {
  const { toast } = useToast();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/whatsapp/reconnect", { method: "POST" });
      if (!res.ok) throw new Error("Failed to reconnect");
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Reconnecting...",
        description: "Starting WhatsApp engine. Please wait for the QR code.",
      });
    },
    onError: () => {
      toast({
        title: "Reconnect Failed",
        description: "Could not restart the WhatsApp engine. Please try again.",
        variant: "destructive",
      });
    },
  });
}

// Wrapper for disconnect with cache invalidation
export function useDisconnect() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useDisconnectWhatsapp({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWhatsappStatusQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetWhatsappGroupsQueryKey() });
        toast({
          title: "Disconnected",
          description: "WhatsApp session has been closed.",
        });
      },
      onError: () => {
        toast({
          title: "Disconnect Error",
          description: "Failed to disconnect properly. Please try again.",
          variant: "destructive",
        });
      }
    }
  });
}
