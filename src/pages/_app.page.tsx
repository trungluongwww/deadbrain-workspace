import { ClockProvider } from "@/hooks/useClock";
import { ConfirmProvider } from "@/components/ConfirmModal";
import { LanguageProvider } from "@/i18n";
import type { AppProps } from "next/app";
import "@fontsource-variable/inter";
import "@/styles.css";
import { TodoProvider } from "@/hooks/useTodos";
import { WorkspaceContext, useWorkspaceState } from "@/hooks/useWorkspace";
import type { Workspace } from "@/utils/workspace";
import { PlaybackProvider } from "@/pages/youtube/Playback";
function WorkspaceProvider({
  initial,
  children,
}: {
  initial: Workspace;
  children: React.ReactNode;
}) {
  const state = useWorkspaceState(initial);
  return (
    <WorkspaceContext.Provider value={state}>
      {children}
    </WorkspaceContext.Provider>
  );
}
export default function App({ Component, pageProps }: AppProps) {
  return (
    <LanguageProvider>
      <ClockProvider>
        <TodoProvider>
          <PlaybackProvider>
            <ConfirmProvider>
              {pageProps.workspace ? (
                <WorkspaceProvider initial={pageProps.workspace}>
                  <Component {...pageProps} />
                </WorkspaceProvider>
              ) : (
                <Component {...pageProps} />
              )}
            </ConfirmProvider>
          </PlaybackProvider>
        </TodoProvider>
      </ClockProvider>
    </LanguageProvider>
  );
}
