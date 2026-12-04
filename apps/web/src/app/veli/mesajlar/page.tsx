"use client";

import { Chat } from "@/components/chat";
import { ParentShell } from "@/components/student-shell";

export default function ParentMessages() {
  return (
    <ParentShell fullHeight>
      <div className="mx-auto flex min-h-0 w-full max-w-[640px] flex-1 flex-col">
        <Chat />
      </div>
    </ParentShell>
  );
}
