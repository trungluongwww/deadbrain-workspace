import type { AppProps } from "next/app";
import "@fontsource-variable/inter";
import "@/styles.css";
import { TodoProvider } from "@/hooks/useTodos";
export default function App({ Component, pageProps }: AppProps) {
  return (
    <TodoProvider>
      <Component {...pageProps} />
    </TodoProvider>
  );
}
