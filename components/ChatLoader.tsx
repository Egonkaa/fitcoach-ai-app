"use client";

import dynamic from "next/dynamic";

// The app restores chat, progress and plans from localStorage, so it renders on the client only.
const AppShell = dynamic(() => import("./AppShell"), {
  ssr: false,
  loading: () => <div className="flex-1" aria-hidden="true" />,
});

export default function ChatLoader() {
  return <AppShell />;
}
