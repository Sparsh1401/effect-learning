import { RGBA, SyntaxStyle } from "@opentui/core"
import { useKeyboard } from "@opentui/react"
import { Cause, Effect, Exit } from "effect"
import { useCallback, useState } from "react"
import { truncate, wrapText } from "../lib/format-text.ts"
import type { EffectNodeState, TerminalLesson } from "../types.ts"
import { ScreenHeader } from "./ui.tsx"

const syntaxStyle = SyntaxStyle.fromStyles({
  keyword: { fg: RGBA.fromHex("#C792EA") },
  string: { fg: RGBA.fromHex("#C3E88D") },
  comment: { fg: RGBA.fromHex("#546E7A"), italic: true },
  number: { fg: RGBA.fromHex("#F78C6C") },
  default: { fg: RGBA.fromHex("#A6ACCD") },
})

function formatResult(value: unknown): string {
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

function formatCause(cause: Cause.Cause<unknown>): string {
  const message =
    Cause.prettyErrors(cause)[0]?.message ??
    Cause.pretty(cause).split("\n").find((line) => line.trim()) ??
    "failed"
  return message.length > 120 ? `${message.slice(0, 117)}...` : message
}

async function runNode(
  run: () => Effect.Effect<unknown, unknown, never>,
): Promise<EffectNodeState> {
  const exit = await Effect.runPromiseExit(run())
  if (Exit.isSuccess(exit)) {
    return { type: "completed", result: formatResult(exit.value) }
  }
  return { type: "failed", error: formatCause(exit.cause) }
}

function stateColor(state: EffectNodeState): string {
  switch (state.type) {
    case "idle":
      return "#6b7280"
    case "running":
      return "#fbbf24"
    case "completed":
      return "#22c55e"
    case "failed":
      return "#ef4444"
  }
}

function idleStates(effects: TerminalLesson["effects"]): Record<string, EffectNodeState> {
  return Object.fromEntries(effects.map((e) => [e.id, { type: "idle" as const }]))
}

function stateLabel(state: EffectNodeState): string {
  switch (state.type) {
    case "idle":
      return "idle"
    case "running":
      return "running..."
    case "completed":
      return `-> ${state.result}`
    case "failed":
      return `FAIL ${state.error}`
  }
}

interface LessonViewProps {
  lesson: TerminalLesson
  index: number
  total: number
  onList: () => void
  onHome: () => void
  onQuit: () => void
  onOpenExercise?: () => void
  onPrev: () => void
  onNext: () => void
}

export function LessonView({
  lesson,
  index,
  total,
  onList,
  onQuit,
  onOpenExercise,
  onPrev,
  onNext,
}: LessonViewProps) {
  const hasEffects = lesson.effects.length > 0
  const [states, setStates] = useState<Record<string, EffectNodeState>>(() =>
    idleStates(lesson.effects),
  )
  const [highlight, setHighlight] = useState<string | null>(null)

  const reset = useCallback(() => {
    setStates(idleStates(lesson.effects))
    setHighlight(null)
  }, [lesson.effects])

  const playAll = useCallback(async () => {
    for (const node of lesson.effects) {
      setStates((s) => ({ ...s, [node.id]: { type: "running" } }))
      setHighlight(node.highlight)
      const next = await runNode(node.run)
      setStates((s) => ({ ...s, [node.id]: next }))
    }
  }, [lesson.effects])

  useKeyboard((key) => {
    if (key.name === "q") onQuit()
    if (key.name === "l" || key.name === "escape") onList()
    if (key.name === "e" && onOpenExercise) onOpenExercise()
    if (hasEffects && key.name === "p") void playAll()
    if (hasEffects && key.name === "r") reset()
    if (key.name === "left" || key.name === "h") onPrev()
    if (key.name === "right") onNext()
  })

  const help = hasEffects
    ? "p play | r reset | left/right move | e drill | l back | q quit"
    : "left/right move | e drill | l back | q quit"

  return (
    <box style={{ flexDirection: "column", flexGrow: 1, padding: 1 }}>
      <ScreenHeader
        title={`${truncate(lesson.name, 48)}  ${index + 1}/${total}`}
        help={help}
      />

      <box style={{ flexDirection: "row", flexGrow: 1, gap: 1 }}>
        <scrollbox style={{ width: "40%", border: true, padding: 1 }} focused={false}>
          <box style={{ flexDirection: "column" }}>
            {wrapText(lesson.description, 34).map((line, i) => (
              <text key={`d-${i}`} fg="#a9b1d6">{line}</text>
            ))}
            <text> </text>
            {lesson.relatedExercise ? (
              <text fg="#9ece6a">Drill: exercises/{lesson.relatedExercise} [e]</text>
            ) : null}
            {lesson.prose.map((line, i) => (
              <text key={i} fg={line ? "#c0caf5" : "#414868"}>
                {line || " "}
              </text>
            ))}
          </box>
        </scrollbox>

        <box style={{ flexGrow: 1, flexDirection: "column", gap: 1 }}>
          <box title="code" style={{ border: true, flexGrow: 1, padding: 1, flexDirection: "column" }}>
            <code content={lesson.code} filetype="typescript" syntaxStyle={syntaxStyle} />
            {highlight ? <text fg="#bb9af7">{`Jump -> ${highlight}`}</text> : null}
          </box>

          <box
            title="effects"
            style={{ border: true, padding: 1, flexDirection: "column" }}
          >
            {hasEffects ? (
              lesson.effects.map((node) => {
                const state = states[node.id] ?? { type: "idle" as const }
                return (
                  <box key={node.id} style={{ flexDirection: "row", gap: 1 }}>
                    <text fg="#7dcfff">[{node.label}]</text>
                    <text fg={stateColor(state)}>{stateLabel(state)}</text>
                  </box>
                )
              })
            ) : (
              <text fg="#565f89">Read-only - use web player for animation</text>
            )}
          </box>
        </box>
      </box>
    </box>
  )
}
