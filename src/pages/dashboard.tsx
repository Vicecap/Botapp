import { ConnectionCard } from "@/components/connection-card";
import { BroadcastSection } from "@/components/broadcast-section";
import { GroupList } from "@/components/group-list";
import { motion } from "framer-motion";
import { MessageSquareShare } from "lucide-react";

export default function Dashboard() {
  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-4 mb-10"
      >
        <div className="w-14 h-14 bg-gradient-to-br from-primary to-accent rounded-2xl flex items-center justify-center shadow-lg shadow-primary/20 text-white">
          <MessageSquareShare className="w-7 h-7" />
        </div>
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-foreground">Broadcaster</h1>
          <p className="text-muted-foreground text-lg mt-1 font-medium">Reach all your WhatsApp groups instantly</p>
        </div>
      </motion.div>

      <div className="space-y-8">
        <ConnectionCard />
        <GroupList />
        <BroadcastSection />
      </div>

      <div className="mt-20 text-center text-sm text-muted-foreground">
        <p>Built with ❤️ using Replit Agent</p>
      </div>
    </div>
  );
}
