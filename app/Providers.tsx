"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AiAssistant } from "@/features/ai/AiAssistant";
import { HumanLiveChat } from "@/features/chat/HumanLiveChat";
import { I18nProvider } from "@/lib/i18n";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <I18nProvider>
      <QueryClientProvider client={queryClient}>
        {children}
        <AiAssistant />
        <HumanLiveChat />
      </QueryClientProvider>
    </I18nProvider>
  );
}
