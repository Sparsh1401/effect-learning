import { useMemo, useState } from "react"
import { catalog, getInitialLessonId, getTerminalLesson } from "./catalog.ts"
import {
  exerciseModules,
  getExerciseEntry,
  getExerciseModule,
} from "./exercise-catalog.ts"
import { ExerciseList } from "./components/ExerciseList.tsx"
import { ExerciseView } from "./components/ExerciseView.tsx"
import { HomeView } from "./components/HomeView.tsx"
import { LessonList } from "./components/LessonList.tsx"
import { LessonView } from "./components/LessonView.tsx"
import { ModuleList } from "./components/ModuleList.tsx"

interface AppProps {
  initialId?: string
  onQuit: () => void
}

type Screen =
  | { kind: "home" }
  | { kind: "contrasts" }
  | { kind: "contrast"; id: string }
  | { kind: "modules" }
  | { kind: "exercises"; moduleId: string }
  | { kind: "exercise"; id: string }

function parseInitialScreen(arg?: string): Screen {
  if (!arg) return { kind: "home" }
  if (arg.startsWith("exercise:")) {
    const id = arg.slice("exercise:".length)
    if (getExerciseEntry(id)) return { kind: "exercise", id }
  }
  if (getExerciseEntry(arg)) return { kind: "exercise", id: arg }
  if (getExerciseModule(arg)) return { kind: "exercises", moduleId: arg }
  if (catalog.some((c) => c.id === arg)) return { kind: "contrast", id: arg }
  return { kind: "home" }
}

function moduleForScreen(screen: Screen) {
  if (screen.kind === "exercises") return getExerciseModule(screen.moduleId)
  if (screen.kind === "exercise") {
    const entry = getExerciseEntry(screen.id)
    return entry ? getExerciseModule(entry.moduleId) : undefined
  }
  return undefined
}

export function App({ initialId, onQuit }: AppProps) {
  const [exiting, setExiting] = useState(false)
  const [screen, setScreen] = useState<Screen>(() =>
    parseInitialScreen(initialId ?? getInitialLessonId([])),
  )

  const requestQuit = () => {
    if (exiting) return
    setExiting(true)
    setTimeout(onQuit, 350)
  }

  const openExercise = (id: string) => setScreen({ kind: "exercise", id })

  const contrastIndex = useMemo(() => {
    if (screen.kind !== "contrast") return -1
    return catalog.findIndex((c) => c.id === screen.id)
  }, [screen])

  const contrastLesson = useMemo(() => {
    if (screen.kind !== "contrast") return undefined
    return getTerminalLesson(screen.id)
  }, [screen])

  const exerciseModule = useMemo(() => moduleForScreen(screen), [screen])

  const exerciseEntry = useMemo(() => {
    if (screen.kind !== "exercise") return undefined
    return getExerciseEntry(screen.id)
  }, [screen])

  const exerciseIndex = useMemo(() => {
    if (!exerciseEntry || !exerciseModule) return -1
    return exerciseModule.exercises.findIndex((e) => e.id === exerciseEntry.id)
  }, [exerciseEntry, exerciseModule])

  const goContrastRelative = (delta: number) => {
    if (screen.kind !== "contrast" || contrastIndex < 0) return
    const next = contrastIndex + delta
    if (next >= 0 && next < catalog.length) {
      setScreen({ kind: "contrast", id: catalog[next]!.id })
    }
  }

  const goExerciseRelative = (delta: number) => {
    if (screen.kind !== "exercise" || !exerciseEntry || !exerciseModule) return
    const idx = exerciseModule.exercises.findIndex((e) => e.id === exerciseEntry.id)
    const next = idx + delta
    if (next >= 0 && next < exerciseModule.exercises.length) {
      setScreen({ kind: "exercise", id: exerciseModule.exercises[next]!.id })
    }
  }

  if (exiting) {
    return (
      <box style={{ flexDirection: "column", flexGrow: 1, padding: 2, justifyContent: "center", alignItems: "center", gap: 1 }}>
        <text fg="#7aa2f7">Thanks for learning Effect!</text>
        <text fg="#565f89">Restoring terminal...</text>
      </box>
    )
  }

  if (screen.kind === "home") {
    return (
      <HomeView
        onContrasts={() => setScreen({ kind: "contrasts" })}
        onExercises={() => setScreen({ kind: "modules" })}
        onQuit={requestQuit}
      />
    )
  }

  if (screen.kind === "contrasts") {
    return (
      <LessonList
        entries={catalog}
        onSelect={(id) => setScreen({ kind: "contrast", id })}
        onHome={() => setScreen({ kind: "home" })}
        onQuit={requestQuit}
      />
    )
  }

  if (screen.kind === "contrast" && contrastLesson) {
    return (
      <LessonView
        lesson={contrastLesson}
        index={contrastIndex}
        total={catalog.length}
        onList={() => setScreen({ kind: "contrasts" })}
        onHome={() => setScreen({ kind: "home" })}
        onQuit={requestQuit}
        onOpenExercise={
          contrastLesson.relatedExercise
            ? () => openExercise(contrastLesson.relatedExercise!)
            : undefined
        }
        onPrev={() => goContrastRelative(-1)}
        onNext={() => goContrastRelative(1)}
      />
    )
  }

  if (screen.kind === "modules") {
    return (
      <ModuleList
        modules={exerciseModules}
        onSelect={(moduleId) => setScreen({ kind: "exercises", moduleId })}
        onHome={() => setScreen({ kind: "home" })}
        onQuit={requestQuit}
      />
    )
  }

  if (screen.kind === "exercises" && exerciseModule) {
    return (
      <ExerciseList
        moduleId={exerciseModule.id}
        exercises={exerciseModule.exercises}
        onSelect={(id) => setScreen({ kind: "exercise", id })}
        onBack={() => setScreen({ kind: "modules" })}
        onQuit={requestQuit}
      />
    )
  }

  if (screen.kind === "exercise" && exerciseEntry && exerciseModule) {
    return (
      <ExerciseView
        entry={exerciseEntry}
        index={exerciseIndex}
        total={exerciseModule.exercises.length}
        onBack={() => setScreen({ kind: "exercises", moduleId: exerciseEntry.moduleId })}
        onQuit={requestQuit}
        onPrev={() => goExerciseRelative(-1)}
        onNext={() => goExerciseRelative(1)}
      />
    )
  }

  return (
    <HomeView
      onContrasts={() => setScreen({ kind: "contrasts" })}
      onExercises={() => setScreen({ kind: "modules" })}
      onQuit={requestQuit}
    />
  )
}
