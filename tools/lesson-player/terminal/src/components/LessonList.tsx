import { useKeyboard } from "@opentui/react"
import { useState } from "react"
import { truncate } from "../lib/format-text.ts"
import type { CatalogEntry } from "../catalog.ts"
import { DetailPanel, ScreenHeader } from "./ui.tsx"

interface LessonListProps {
  entries: ReadonlyArray<CatalogEntry>
  onSelect: (id: string) => void
  onHome: () => void
  onQuit: () => void
}

export function LessonList({ entries, onSelect, onHome, onQuit }: LessonListProps) {
  const [cursor, setCursor] = useState(0)

  useKeyboard((key) => {
    if (key.name === "q") onQuit()
    if (key.name === "l" || key.name === "escape") onHome()
    if (key.name === "up" || key.name === "k") setCursor((c) => Math.max(0, c - 1))
    if (key.name === "down" || key.name === "j") setCursor((c) => Math.min(entries.length - 1, c + 1))
    if (key.name === "return") onSelect(entries[cursor]!.id)
  })

  const current = entries[cursor]

  return (
    <box style={{ flexDirection: "column", flexGrow: 1, padding: 1 }}>
      <ScreenHeader
        title="Contrasts"
        help="up/down move | Enter open | l home | q quit"
      />

      <scrollbox style={{ flexGrow: 1, border: true, padding: 1 }} focused>
        {entries.map((entry, i) => (
          <box key={entry.id} style={{ flexDirection: "column", marginBottom: 1 }}>
            <box style={{ flexDirection: "row", gap: 1 }}>
              <text fg={i === cursor ? "#bb9af7" : "#565f89"}>{i === cursor ? ">" : " "}</text>
              <text fg={i === cursor ? "#c0caf5" : "#a9b1d6"}>
                {truncate(entry.name, 52)}
                {entry.interactive ? " *" : ""}
              </text>
            </box>
            <text fg="#414868">  {entry.concept}</text>
          </box>
        ))}
      </scrollbox>

      {current ? (
        <DetailPanel
          lines={[current.description]}
          meta={[
            ...(current.exercise ? [`drill: exercises/${current.exercise}`] : []),
            current.interactive ? "* live Effect execution in terminal" : "read-only contrast in terminal",
          ]}
          accent="#7dcfff"
        />
      ) : null}
    </box>
  )
}
