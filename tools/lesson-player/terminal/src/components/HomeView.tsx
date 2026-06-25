import { useKeyboard } from "@opentui/react"
import { useState } from "react"
import { catalog } from "../course-catalog.ts"
import { exerciseCount, exerciseModules } from "../exercise-catalog.ts"
import { DetailPanel, ScreenHeader } from "./ui.tsx"

interface HomeViewProps {
  onContrasts: () => void
  onExercises: () => void
  onQuit: () => void
}

const items = [
  { key: "contrasts", label: "Contrasts", detail: `${catalog.length} lessons - plain TS pain -> Effect fix` },
  { key: "exercises", label: "Exercises", detail: `${exerciseCount} reps in ${exerciseModules.length} modules - guide -> exercise.ts -> vitest` },
] as const

export function HomeView({ onContrasts, onExercises, onQuit }: HomeViewProps) {
  const [cursor, setCursor] = useState(0)

  useKeyboard((key) => {
    if (key.name === "q") onQuit()
    if (key.name === "up" || key.name === "k") setCursor((c) => Math.max(0, c - 1))
    if (key.name === "down" || key.name === "j") setCursor((c) => Math.min(items.length - 1, c + 1))
    if (key.name === "return") {
      if (items[cursor]!.key === "contrasts") onContrasts()
      else onExercises()
    }
    if (key.name === "c") onContrasts()
    if (key.name === "e") onExercises()
  })

  const current = items[cursor]

  return (
    <box style={{ flexDirection: "column", flexGrow: 1, padding: 1 }}>
      <ScreenHeader
        title="effect-learning"
        help="up/down move | Enter open | c contrasts | e exercises | q quit"
      />

      <scrollbox style={{ flexGrow: 1, border: true, padding: 1 }} focused>
        {items.map((item, i) => (
          <box key={item.key} style={{ flexDirection: "row", gap: 1, marginBottom: 1 }}>
            <text fg={i === cursor ? "#bb9af7" : "#565f89"}>{i === cursor ? ">" : " "}</text>
            <text fg={i === cursor ? "#c0caf5" : "#a9b1d6"}>{item.label}</text>
          </box>
        ))}
      </scrollbox>

      {current ? (
        <DetailPanel lines={[current.detail, "Flow: contrast -> exercise drill"]} accent="#7dcfff" />
      ) : null}
    </box>
  )
}
