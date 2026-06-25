import { useKeyboard } from "@opentui/react"
import { useState } from "react"
import { truncate } from "../lib/format-text.ts"
import type { ExerciseEntry } from "../types.ts"
import { DetailPanel, ScreenHeader } from "./ui.tsx"

interface ExerciseListProps {
  moduleId: string
  exercises: ReadonlyArray<ExerciseEntry>
  onSelect: (id: string) => void
  onBack: () => void
  onQuit: () => void
}

export function ExerciseList({ moduleId, exercises, onSelect, onBack, onQuit }: ExerciseListProps) {
  const [cursor, setCursor] = useState(0)

  const openCurrent = () => {
    const target = exercises[cursor]
    if (target) onSelect(target.id)
  }

  useKeyboard((key) => {
    if (key.name === "q") onQuit()
    if (key.name === "l" || key.name === "escape") onBack()
    if (key.name === "up" || key.name === "k") setCursor((c) => Math.max(0, c - 1))
    if (key.name === "down" || key.name === "j") setCursor((c) => Math.min(exercises.length - 1, c + 1))
    if (key.name === "return" || key.name === "o") openCurrent()
  })

  const current = exercises[cursor]

  return (
    <box style={{ flexDirection: "column", flexGrow: 1, padding: 1 }}>
      <ScreenHeader title={moduleId} help="up/down move | Enter/o open | l modules | q quit" />

      <scrollbox style={{ flexGrow: 1, border: true, padding: 1 }} focused>
        {exercises.map((entry, i) => (
          <box key={entry.id} style={{ flexDirection: "row", gap: 1, marginBottom: 1 }}>
            <text fg={i === cursor ? "#bb9af7" : "#565f89"}>{i === cursor ? ">" : " "}</text>
            <text fg={i === cursor ? "#c0caf5" : "#a9b1d6"}>{truncate(entry.title, 58)}</text>
            {entry.hasTests ? <text fg="#9ece6a">test</text> : null}
          </box>
        ))}
      </scrollbox>

      {current ? (
        <DetailPanel
          lines={[current.title, `exercises/${current.id}/`]}
          meta={[
            "Opens: teaching guide + exercise.ts + vitest",
            "Edit exercise.ts in your editor, then press t in exercise view",
          ]}
        />
      ) : null}
    </box>
  )
}
