import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useWhatsAppGroups, useWhatsAppStatus, useRefreshGroups, useGroupLinks, GroupLink } from "@/hooks/use-whatsapp";
import {
  Users, Search, RefreshCw, Loader2, Download,
  Copy, FileDown, Check, Link2, FileText,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useEffect, useRef } from "react";

function downloadCSV(groups: Array<{ id: string; name: string; participantCount: number }>) {
  const header = "Group Name,Members,Group ID";
  const rows = groups.map(g =>
    `"${g.name.replace(/"/g, '""')}",${g.participantCount},"${g.id}"`
  );
  const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `whatsapp-groups-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function formatLinks(links: GroupLink[]): string {
  return links
    .map(l => `${l.number}. ${l.name}\n   ${l.link}`)
    .join("\n\n");
}

function downloadLinks(links: GroupLink[]) {
  const text = formatLinks(links);
  const blob = new Blob([text], { type: "text/plain;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `whatsapp-group-links-${new Date().toISOString().slice(0, 10)}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

function LinksDialog({
  open,
  onClose,
  links,
  isFetching,
  fetchedCount,
  total,
}: {
  open: boolean;
  onClose: () => void;
  links: GroupLink[];
  isFetching: boolean;
  fetchedCount: number;
  total: number;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(formatLinks(links));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const progress = total > 0 ? Math.min((fetchedCount / total) * 100, 99) : 0;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl w-full">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="w-5 h-5 text-primary" />
            Group Invite Links
          </DialogTitle>
          <DialogDescription>
            {isFetching
              ? `Fetching links… ${fetchedCount} of ${total}`
              : `${links.length} links extracted`}
          </DialogDescription>
        </DialogHeader>

        {isFetching && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground font-medium">
              <span>Fetching invite links…</span>
              <span>{fetchedCount} / {total}</span>
            </div>
            <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground text-center">
              This can take a minute — fetching one link at a time to stay safe
            </p>
          </div>
        )}

        {!isFetching && links.length > 0 && (
          <>
            <ScrollArea className="h-[380px] rounded-xl border border-border/50 bg-muted/20 p-4">
              <div className="space-y-3 font-mono text-sm">
                {links.map((l) => (
                  <div key={l.number} className="space-y-0.5">
                    <p className="font-semibold text-foreground font-sans">
                      {l.number}. {l.name}
                    </p>
                    <p className={`text-xs break-all pl-4 ${l.link === "(unavailable)" ? "text-muted-foreground italic" : "text-primary"}`}>
                      {l.link}
                    </p>
                  </div>
                ))}
              </div>
            </ScrollArea>

            <div className="flex gap-2 flex-wrap">
              <Button
                variant="outline"
                className="rounded-xl gap-1.5 flex-1"
                onClick={handleCopy}
              >
                {copied
                  ? <><Check className="w-4 h-4 text-primary" />Copied!</>
                  : <><Copy className="w-4 h-4" />Copy All</>}
              </Button>
              <Button
                variant="outline"
                className="rounded-xl gap-1.5 flex-1"
                onClick={() => downloadLinks(links)}
              >
                <FileText className="w-4 h-4" />
                Download TXT
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function GroupList() {
  const { data: status } = useWhatsAppStatus();
  const isReady = status?.state === 'ready';
  const { data } = useWhatsAppGroups(isReady);
  const { mutate: refreshGroups, isPending: isRefreshing } = useRefreshGroups();
  const { mutate: fetchLinks, isPending: isFetchingLinks, data: linkData } = useGroupLinks();
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(false);
  const [linksOpen, setLinksOpen] = useState(false);
  const [linkProgress, setLinkProgress] = useState(0);
  const linkIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const groups = data?.groups || [];
  const hasGroups = groups.length > 0;
  const filteredGroups = groups.filter(g =>
    g.name.toLowerCase().includes(search.toLowerCase())
  );

  // Estimate link fetch progress locally (200ms per group)
  useEffect(() => {
    if (isFetchingLinks) {
      setLinkProgress(0);
      linkIntervalRef.current = setInterval(() => {
        setLinkProgress(prev => {
          const next = prev + 1;
          if (groups.length > 0 && next >= groups.length) {
            if (linkIntervalRef.current) clearInterval(linkIntervalRef.current);
          }
          return next;
        });
      }, 220);
    } else {
      if (linkIntervalRef.current) {
        clearInterval(linkIntervalRef.current);
        linkIntervalRef.current = null;
      }
    }
    return () => { if (linkIntervalRef.current) clearInterval(linkIntervalRef.current); };
  }, [isFetchingLinks, groups.length]);

  const handleExtractLinks = () => {
    setLinksOpen(true);
    fetchLinks();
  };

  const handleCopyNames = async () => {
    await navigator.clipboard.writeText(groups.map(g => g.name).join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isReady) return null;

  return (
    <>
      <Accordion type="single" collapsible className="w-full bg-white/80 dark:bg-card/80 backdrop-blur-xl rounded-2xl shadow-lg border border-border/50 overflow-hidden mt-8">
        <AccordionItem value="groups" className="border-0">
          <AccordionTrigger className="px-6 py-4 hover:no-underline hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="p-2 bg-primary/10 rounded-lg text-primary shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="flex flex-col items-start min-w-0">
                <span className="font-semibold text-lg">Your Groups</span>
                <span className="text-xs text-muted-foreground font-normal">
                  {hasGroups ? `${groups.length} groups loaded` : "Click to load your groups"}
                </span>
              </div>
            </div>
          </AccordionTrigger>

          <AccordionContent className="px-6 pb-6 pt-2">
            {!hasGroups ? (
              <div className="flex flex-col items-center py-10 text-center text-muted-foreground gap-4">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <Download className="w-7 h-7 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-foreground text-lg mb-1">Groups not loaded yet</p>
                  <p className="text-sm max-w-xs">
                    Loading groups makes a request to WhatsApp. Only do this once — they'll stay cached as long as you're connected.
                  </p>
                </div>
                <Button
                  onClick={() => refreshGroups()}
                  disabled={isRefreshing}
                  className="rounded-xl px-8 h-11"
                >
                  {isRefreshing
                    ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Loading groups… this can take up to a minute</>
                    : <><Download className="w-4 h-4 mr-2" />Load My Groups</>}
                </Button>
              </div>
            ) : (
              <>
                {/* Toolbar */}
                <div className="flex items-center gap-2 mb-4 flex-wrap">
                  <div className="relative flex-1 min-w-[160px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search groups..."
                      className="pl-9 bg-muted/50 border-transparent focus-visible:ring-primary/20 rounded-xl"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-xl gap-1.5 shrink-0"
                    onClick={handleCopyNames}
                  >
                    {copied
                      ? <><Check className="w-3.5 h-3.5 text-primary" />Copied!</>
                      : <><Copy className="w-3.5 h-3.5" />Copy Names</>}
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-xl gap-1.5 shrink-0"
                    onClick={() => downloadCSV(groups)}
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    Save CSV
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-xl gap-1.5 shrink-0"
                    onClick={handleExtractLinks}
                    disabled={isFetchingLinks}
                  >
                    {isFetchingLinks
                      ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Fetching…</>
                      : <><Link2 className="w-3.5 h-3.5" />Extract Links</>}
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-xl shrink-0"
                    title="Reload groups from WhatsApp"
                    onClick={() => refreshGroups()}
                    disabled={isRefreshing}
                  >
                    <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
                  </Button>
                </div>

                {/* Group list */}
                <ScrollArea className="h-[300px] rounded-xl border border-border/50 bg-muted/20 p-4">
                  {filteredGroups.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-12">
                      <Users className="w-12 h-12 opacity-20 mb-3" />
                      <p>No groups match your search.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {filteredGroups.map(group => (
                        <div
                          key={group.id}
                          className="flex justify-between items-center p-3.5 bg-card hover:bg-muted/80 rounded-xl transition-colors border border-border/40 shadow-sm"
                        >
                          <span className="font-medium text-foreground truncate pr-4">{group.name}</span>
                          <Badge variant="secondary" className="shrink-0 font-normal">
                            {group.participantCount} members
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </>
            )}
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <LinksDialog
        open={linksOpen}
        onClose={() => setLinksOpen(false)}
        links={linkData ?? []}
        isFetching={isFetchingLinks}
        fetchedCount={linkProgress}
        total={groups.length}
      />
    </>
  );
}
