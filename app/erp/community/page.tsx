import { Metadata } from "next";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { CommunityChat } from "./components/CommunityChat";

export const metadata: Metadata = {
  title: "Community & Collaboration Hub | Shohoj Ledger",
  description: "Connect, chat, share files, and collaborate across staff and members in real time.",
};

export default async function CommunityPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <div className="p-3 md:p-5 h-[calc(100vh-80px)] w-full overflow-hidden">
      <div className="h-full w-full overflow-hidden rounded-[20px] border border-[var(--border-main)] bg-[var(--surface-main)] shadow-sm">
        <CommunityChat />
      </div>
    </div>
  );
}
