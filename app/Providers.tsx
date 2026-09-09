"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/components/providers/AuthProvider";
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
        <AuthProvider>
          {children}
          <AiAssistant />
          <HumanLiveChat />
        </AuthProvider>
      </QueryClientProvider>
    </I18nProvider>
  );
}
