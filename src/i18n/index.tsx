import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { messages, type Language } from "./messages";

const preference = "deadbrain.language";
const LanguageContext = createContext<
  | (ReturnType<typeof messages> & {
      setLanguage: (language: Language) => void;
    })
  | null
>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, select] = useState<Language>("vi");
  useEffect(() => {
    try {
      if (localStorage.getItem(preference) === "en") select("en");
    } catch {
      // Storage may be unavailable in private browsing.
    }
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  function setLanguage(next: Language) {
    select(next);
    try {
      localStorage.setItem(preference, next);
    } catch {
      // The selected language still applies for this session.
    }
  }
  return (
    <LanguageContext.Provider value={{ ...messages(language), setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}
export function useLanguage() {
  return useContext(LanguageContext)!;
}
