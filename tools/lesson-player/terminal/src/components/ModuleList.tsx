import { useKeyboard } from "@opentui/react"
import { useState } from "react"
import type { ExerciseModule } from "../types.ts"
import { DetailPanel, ScreenHeader } from "./ui.tsx"

interface ModuleListProps {
  modules: ReadonlyArray<ExerciseModule>
  onSelect: (moduleId: string) => void
  onHome: () => void
  onQuit: () => void
}

export function ModuleList({ modules, onSelect, onHome, onQuit }: ModuleListProps) {
  const [cursor, setCursor] = useState(0)

  useKeyboard((key) => {
    if (key.name === "q") onQuit()
    if (key.name === "l" || key.name === "escape") onHome()
    if (key.name === "up" || key.name === "k") setCursor((c) => Math.max(0, c - 1))
    if (key.name === "down" || key.name === "j") setCursor((c) => Math.min(modules.length - 1, c + 1))
    if (key.name === "return") onSelect(modules[cursor]!.id)
  })

  const current = modules[cursor]

  return (
    <box style={{ flexDirection: "column", flexGrow: 1, padding: 1 }}>
      <ScreenHeader title="Exercise modules" help="up/down move | Enter open | l home | q quit" />

      <scrollbox style={{ flexGrow: 1, border: true, padding: 1 }} focused>
        {modules.map((mod, i) => (
          <box key={mod.id} style={{ flexDirection: "row", gap: 1, marginBottom: 1 }}>
            <text fg={i === cursor ? "#bb9af7" : "#565f89"}>{i === cursor ? ">" : " "}</text>
            <text fg={i === cursor ? "#c0caf5" : "#a9b1d6"}>{mod.id}</text>
            <text fg="#414868">({mod.exercises.length})</text>
          </box>
        ))}
      </scrollbox>

      {current ? (
        <DetailPanel
          lines={[`${current.exercises.length} exercises in this module`]}
          meta={["Edit exercise.ts in your editor, then press t in exercise view"]}
        />
      ) : null}
    </box>
  )
}
