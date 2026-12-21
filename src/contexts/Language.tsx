"use client"

import { createContext, useContext, useState } from "react"
import en from "@/datas/languages/en.json"
import id from "@/datas/languages/id.json"

const translations = { en, id }

const LangContext = createContext<any>(null)

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<"en" | "id">("en")

  const t = translations[lang]

  return (
    <LangContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LangContext.Provider>
  )
}

export const useLang = () => useContext(LangContext)
