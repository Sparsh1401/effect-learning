import { RGBA, SyntaxStyle } from "@opentui/core"
import { useAppContext, useKeyboard } from "@opentui/react"
import { join } from "node:path"
import { useCallback, useEffect, useMemo, useState } from "react"
import { truncate, wrapText } from "../lib/format-text.ts"
import { loadExerciseDetail } from "../lib/load-exercise.ts"
import { runExerciseScript, runExerciseTests } from "../lib/run-exercise-test.ts"
import { TUI, panelStyle } from "../theme.ts"
import type { ExerciseEntry, PlaybookCheckpoint } from "../types.ts"
import { ScreenHeader } from "./ui.tsx"

const syntaxStyle = SyntaxStyle.fromStyles({
  keyword: { fg: RGBA.fromHex(TUI.active) },
  string: { fg: RGBA.fromHex(TUI.success) },
  comment: { fg: RGBA.fromHex(TUI.muted), italic: true },
  number: { fg: RGBA.fromHex(TUI.primary) },
  default: { fg: RGBA.fromHex(TUI.text) },
})

type RightPanel = "prompt" | "code" | "output" | "solution" | "help"
type FocusPane = "playbook" | "checkpoints" | RightPanel

interface CheckpointProgress {
  readonly active: number
  readonly revealed: number
}

const PLAYBOOK_WIDTH = 50
const PLAYBOOK_TEXT_WIDTH = 42
const SECTION_RAIL_WIDTH = 30
const CRITERIA_TEXT_WIDTH = 68
const REPO_ROOT = join(import.meta.dir, "../../../../..")

const initialCheckpointProgress: CheckpointProgress = { active: 0, revealed: 0 }

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function MdLines({ text, width = 34 }: { text: string; width?: number }) {
  return (
    <box style={{ flexDirection: "column" }}>
      {text.split("\n").flatMap((line, i) => {
        if (!line.trim()) return [<text key={`b-${i}`}> </text>]
        const fg = line.startsWith("#")
          ? TUI.primary
          : line.startsWith("```")
            ? TUI.muted
            : line.startsWith("- ")
              ? TUI.success
              : line.includes("Effect") || line.includes("Promise")
                ? TUI.info
                : TUI.text
        if (line.length > width && !line.startsWith("#")) {
          return wrapText(line, width).map((part, j) => (
            <text key={`${i}-${j}`} fg={fg}>{part}</text>
          ))
        }
        return [<text key={`l-${i}`} fg={fg}>{line}</text>]
      })}
    </box>
  )
}

function PromptLines({ text, width = 50 }: { text: string; width?: number }) {
  return (
    <box style={{ flexDirection: "column" }}>
      {text.split("\n").flatMap((line, i) => {
        if (!line.trim()) return [<text key={`pb-${i}`}> </text>]
        const fg = line.startsWith("#")
          ? TUI.primary
          : line.startsWith("**")
            ? TUI.warning
            : line.startsWith("- ")
              ? TUI.success
              : line.includes("`") || line.includes("Effect.")
                ? TUI.active
                : line.includes("never") || line.includes("must") || line.includes("Before")
                  ? TUI.yellow
                  : TUI.text
        return wrapText(line, width).map((part, j) => (
          <text key={`${i}-${j}`} fg={fg}>{part}</text>
        ))
      })}
    </box>
  )
}

function HelpPanel() {
  const lines = [
    "1 guide: read section-by-section",
    "2 prompt: colorful task brief",
    "3 code: current exercise.ts",
    "4 output: vitest/run output",
    "5 check point: focus right checkpoint rail",
    "6 solution: show solution.ts",
    "Space: reveal next playbook checkpoint",
    "up/down: move selected checkpoint when guide/checkpoint rail is focused",
    "e: open exercise.ts in nvim, then return here",
    "s: toggle code <-> solution",
    "t: run tests | r: run exercise.ts | h: hint",
    "?: show this help | l/Esc: back | q: quit",
  ]

  return (
    <box style={{ flexDirection: "column" }}>
      {lines.map((line) => (
        <text key={line} fg={line.startsWith("?") ? TUI.active : line.includes(":") ? TUI.info : TUI.text}>
          {line}
        </text>
      ))}
    </box>
  )
}

function CheckpointBody({
  exerciseTitle,
  checkpoint,
  index,
  total,
}: {
  exerciseTitle: string
  checkpoint: PlaybookCheckpoint
  index: number
  total: number
}) {
  const text = [`## ${checkpoint.title}`, checkpoint.body].filter(Boolean).join("\n\n")

  return (
    <box style={{ flexDirection: "column" }}>
      <text fg={TUI.primary}>{exerciseTitle}</text>
      <text fg={TUI.success}>section {index + 1}/{total} · Space to advance</text>
      <text> </text>
      <MdLines text={text} width={PLAYBOOK_TEXT_WIDTH} />
    </box>
  )
}

function SectionRail({
  checkpoints,
  active,
  revealed,
  focused,
}: {
  checkpoints: ReadonlyArray<PlaybookCheckpoint>
  active: number
  revealed: number
  focused: boolean
}) {
  return (
    <scrollbox
      title="5 check point"
      style={{ width: SECTION_RAIL_WIDTH, border: true, padding: 1, ...panelStyle }}
      focused={false}
    >
      <box style={{ flexDirection: "column" }}>
        <text fg={focused ? TUI.active : TUI.muted}>5 focus | up/down select</text>
        <text fg={TUI.muted}>Space reveals next</text>
        <text> </text>
        {checkpoints.map((checkpoint, i) => {
          const isRevealed = i <= revealed
          const isActive = i === active
          const marker = isActive ? ">" : isRevealed ? "x" : " "
          return (
            <box key={`${checkpoint.title}-${i}`} style={{ flexDirection: "row", gap: 1, marginBottom: 1 }}>
              <text fg={isActive ? TUI.active : isRevealed ? TUI.success : TUI.muted}>[{marker}]</text>
              <text fg={isActive ? TUI.text : isRevealed ? TUI.secondary : TUI.muted}>
                {truncate(checkpoint.title, 22)}
              </text>
            </box>
          )
        })}
      </box>
    </scrollbox>
  )
}

function CriteriaList({
  criteria,
  complete,
}: {
  criteria: ReadonlyArray<string>
  complete: boolean
}) {
  return (
    <box title="done when" style={{ border: true, padding: 1, flexDirection: "column", ...panelStyle }}>
      {criteria.flatMap((criterion, i) =>
        wrapText(`${complete ? "[x]" : "[ ]"} ${criterion}`, CRITERIA_TEXT_WIDTH).map((line, j) => (
          <text key={`${i}-${j}`} fg={complete ? TUI.success : TUI.muted}>
            {line}
          </text>
        )),
      )}
    </box>
  )
}

function ShortcutBar({ helpFocused }: { helpFocused: boolean }) {
  const shortcuts = [
    "? help",
    "e nvim",
    "s code/solution",
    "Space reveal",
    "t test",
    "r run",
    "h hint",
    "l back",
    "q quit",
  ]

  return (
    <box title="shortcuts" style={{ border: true, padding: 1, flexDirection: "column", ...panelStyle }}>
      <box style={{ flexDirection: "row", gap: 1 }}>
        {shortcuts.slice(0, 5).map((shortcut) => (
          <text key={shortcut} fg={shortcut.startsWith("?") && helpFocused ? TUI.active : TUI.muted}>
            {shortcut}
          </text>
        ))}
      </box>
      <box style={{ flexDirection: "row", gap: 1 }}>
        {shortcuts.slice(5).map((shortcut) => (
          <text key={shortcut} fg={TUI.muted}>
            {shortcut}
          </text>
        ))}
      </box>
    </box>
  )
}

interface ExerciseViewProps {
  entry: ExerciseEntry
  index: number
  total: number
  onBack: () => void
  onQuit: () => void
  onPrev: () => void
  onNext: () => void
}

export function ExerciseView({ entry, index, total, onBack, onQuit, onPrev, onNext }: ExerciseViewProps) {
  const { renderer } = useAppContext()
  const [detailVersion, setDetailVersion] = useState(0)
  const detail = useMemo(() => loadExerciseDetail(entry), [entry.id, detailVersion])
  const [panel, setPanel] = useState<RightPanel>("code")
  const [focusedPane, setFocusedPane] = useState<FocusPane>("code")
  const [hintLevel, setHintLevel] = useState(0)
  const [output, setOutput] = useState("Press [t] vitest | [r] run exercise.ts")
  const [running, setRunning] = useState(false)
  const [checkpointProgress, setCheckpointProgress] = useState<CheckpointProgress>(initialCheckpointProgress)
  const [testsPassed, setTestsPassed] = useState(false)

  useEffect(() => {
    setPanel("code")
    setFocusedPane("code")
    setHintLevel(0)
    setOutput("Press [t] vitest | [r] run exercise.ts")
    setCheckpointProgress(initialCheckpointProgress)
    setTestsPassed(false)
  }, [entry.id])

  const openInNvim = useCallback(async () => {
    if (running) return
    const exercisePath = join(REPO_ROOT, "exercises", entry.id, "exercise.ts")
    setOutput(`Opening nvim ${exercisePath}`)
    renderer?.suspend()
    const proc = Bun.spawn(["nvim", exercisePath], {
      cwd: REPO_ROOT,
      stdin: "inherit",
      stdout: "inherit",
      stderr: "inherit",
    })
    const exitCode = await proc.exited
    renderer?.resume()
    setDetailVersion((n) => n + 1)
    setPanel("code")
    setFocusedPane("code")
    setOutput(exitCode === 0 ? "nvim closed. Reloaded exercise.ts." : `nvim exited ${exitCode}. Reloaded exercise.ts.`)
  }, [entry.id, renderer, running])

  const checkpointCount = detail.playbookCheckpoints.length
  const lastCheckpoint = Math.max(0, checkpointCount - 1)
  const activeCheckpoint = clamp(checkpointProgress.active, 0, lastCheckpoint)
  const revealedCheckpoint = clamp(checkpointProgress.revealed, 0, lastCheckpoint)
  const currentCheckpoint = detail.playbookCheckpoints[activeCheckpoint] ?? {
    title: "playbook",
    body: detail.playbookRaw,
  }

  const advanceCheckpoint = useCallback(() => {
    setCheckpointProgress((progress) => {
      const next = clamp(progress.revealed + 1, 0, lastCheckpoint)
      return { active: next, revealed: next }
    })
  }, [lastCheckpoint])

  const moveCheckpoint = useCallback((delta: number) => {
    setCheckpointProgress((progress) => ({
      ...progress,
      active: clamp(progress.active + delta, 0, progress.revealed),
    }))
  }, [])

  const runTests = useCallback(async () => {
    if (!entry.hasTests || running) return
    setRunning(true)
    setPanel("output")
    setFocusedPane("output")
    setOutput("Running vitest...")
    const result = await runExerciseTests(entry.id)
    setTestsPassed(result.passed)
    if (result.passed) {
      setCheckpointProgress({ active: lastCheckpoint, revealed: lastCheckpoint })
    }
    setOutput(
      `${result.passed ? "PASS" : "FAIL"} (exit ${result.exitCode})\n\n${result.output}`,
    )
    setRunning(false)
  }, [entry.hasTests, entry.id, lastCheckpoint, running])

  const runScript = useCallback(async () => {
    if (running) return
    setRunning(true)
    setPanel("output")
    setFocusedPane("output")
    setOutput("Running exercise.ts...")
    const result = await runExerciseScript(entry.id)
    setOutput(
      `${result.passed ? "OK" : "ERROR"} (exit ${result.exitCode})\n\n${result.output}`,
    )
    setRunning(false)
  }, [entry.id, running])

  useKeyboard((key) => {
    if (key.name === "q") onQuit()
    if (key.name === "l" || key.name === "escape") onBack()
    if (key.name === "return" && focusedPane === "code") void runTests()
    if (key.name === "t" && entry.hasTests) void runTests()
    if (key.name === "r") void runScript()
    if (key.name === "e") void openInNvim()
    if (key.name === "h") setHintLevel((n) => Math.min(n + 1, detail.hints.length))
    if (key.name === "?" || key.sequence === "?") {
      setPanel("help")
      setFocusedPane("help")
    }
    if (key.name === "s") {
      const next = panel === "solution" ? "code" : "solution"
      setPanel(next)
      setFocusedPane(next)
    }
    if (key.name === "space" || key.sequence === " ") advanceCheckpoint()
    if ((focusedPane === "playbook" || focusedPane === "checkpoints") && (key.name === "up" || key.name === "k")) {
      moveCheckpoint(-1)
    }
    if ((focusedPane === "playbook" || focusedPane === "checkpoints") && (key.name === "down" || key.name === "j")) {
      moveCheckpoint(1)
    }
    if (key.name === "1") setFocusedPane("playbook")
    if (key.name === "2") {
      setPanel("prompt")
      setFocusedPane("prompt")
    }
    if (key.name === "3") {
      setPanel("code")
      setFocusedPane("code")
    }
    if (key.name === "4") {
      setPanel("output")
      setFocusedPane("output")
    }
    if (key.name === "5") setFocusedPane("checkpoints")
    if (key.name === "6") {
      setPanel("solution")
      setFocusedPane("solution")
    }
    if (key.name === "left") onPrev()
    if (key.name === "right") onNext()
  })

  const hintText =
    hintLevel === 0
      ? null
      : detail.hints[hintLevel - 1] ?? "No more hints - check solution.ts when stuck"

  const tab = (name: string, key: RightPanel) =>
    focusedPane === key ? `[${name}]` : ` ${name} `

  return (
    <box style={{ flexDirection: "column", flexGrow: 1, padding: 1, backgroundColor: TUI.bg }}>
      <ScreenHeader
        title={`${truncate(entry.title, 44)}  ${index + 1}/${total}`}
        help="Press ? for shortcuts | e opens nvim | t runs tests"
      />

      <text fg={TUI.muted}>exercises/{entry.id}/exercise.ts</text>

      {hintText ? (
        <box style={{ flexDirection: "column", border: true, padding: 1, marginTop: 1, ...panelStyle }}>
          <text fg={TUI.active}>Hint {hintLevel}/{detail.hints.length}: {hintText}</text>
        </box>
      ) : null}

      <box style={{ flexDirection: "row", flexGrow: 1, gap: 1, marginTop: 1 }}>
        <scrollbox
          title="1 guide"
          style={{ width: PLAYBOOK_WIDTH, border: true, padding: 1, ...panelStyle }}
          focused={false}
        >
          <CheckpointBody
            exerciseTitle={entry.title}
            checkpoint={currentCheckpoint}
            index={activeCheckpoint}
            total={checkpointCount}
          />
        </scrollbox>

        <box style={{ flexGrow: 1, flexDirection: "column", gap: 1, minWidth: 54 }}>
          <box style={{ flexDirection: "row", gap: 1 }}>
            <text fg={focusedPane === "playbook" ? TUI.active : TUI.muted}> {focusedPane === "playbook" ? "[1 guide]" : " 1 guide "}</text>
            <text fg={focusedPane === "prompt" ? TUI.active : TUI.muted}>{tab("2 prompt", "prompt")}</text>
            <text fg={focusedPane === "code" ? TUI.active : TUI.muted}>{tab("3 code", "code")}</text>
            <text fg={focusedPane === "output" ? TUI.active : TUI.muted}>{tab("4 output", "output")}</text>
            <text fg={focusedPane === "solution" ? TUI.active : TUI.muted}>{tab("6 solution", "solution")}</text>
            {entry.hasTests ? <text fg={TUI.muted}>| Enter in code = test</text> : null}
          </box>

          {panel === "code" ? (
            <scrollbox
              title="3 exercise.ts - edit in your editor, then t to test"
              style={{ border: true, flexGrow: 1, padding: 1, ...panelStyle }}
              focused={false}
            >
              <code content={detail.exerciseCode} filetype="typescript" syntaxStyle={syntaxStyle} />
            </scrollbox>
          ) : panel === "solution" ? (
            <scrollbox
              title="6 solution.ts - compare after trying"
              style={{ border: true, flexGrow: 1, padding: 1, ...panelStyle }}
              focused={false}
            >
              <code content={detail.solutionCode} filetype="typescript" syntaxStyle={syntaxStyle} />
            </scrollbox>
          ) : panel === "help" ? (
            <scrollbox
              title="? shortcuts"
              style={{ border: true, flexGrow: 1, padding: 1, ...panelStyle }}
              focused={false}
            >
              <HelpPanel />
            </scrollbox>
          ) : panel === "output" ? (
            <scrollbox
              title="4 test / run output"
              style={{ border: true, flexGrow: 1, padding: 1, ...panelStyle }}
              focused={false}
            >
              <box style={{ flexDirection: "column" }}>
                {output.split("\n").map((line, i) => (
                  <text
                    key={i}
                    fg={
                      line.startsWith("PASS") || line.startsWith("OK")
                        ? TUI.success
                        : line.startsWith("FAIL") || line.startsWith("ERROR") || line.includes("FAIL")
                          ? TUI.error
                          : line.includes("Test Files") || line.includes("Tests")
                            ? TUI.info
                            : TUI.text
                    }
                  >
                    {line || " "}
                  </text>
                ))}
              </box>
            </scrollbox>
          ) : (
            <scrollbox
              title="2 prompt - your task"
              style={{ border: true, flexGrow: 1, padding: 1, ...panelStyle }}
              focused={false}
            >
              <PromptLines text={detail.prompt || detail.readme} width={54} />
            </scrollbox>
          )}

          {detail.completionCriteria.length > 0 ? (
            <CriteriaList criteria={detail.completionCriteria} complete={testsPassed} />
          ) : null}
        </box>

        <SectionRail
          checkpoints={detail.playbookCheckpoints}
          active={activeCheckpoint}
          revealed={revealedCheckpoint}
          focused={false}
        />
      </box>

      <ShortcutBar helpFocused={focusedPane === "help"} />
    </box>
  )
}
