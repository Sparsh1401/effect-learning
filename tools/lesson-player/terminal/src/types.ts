export type EffectNodeState =
  | { type: "idle" }
  | { type: "running" }
  | { type: "completed"; result: string }
  | { type: "failed"; error: string }

export interface TerminalEffectNode {
  readonly id: string
  readonly label: string
  readonly highlight: string
  readonly run: () => import("effect").Effect.Effect<unknown, unknown, never>
}

export interface TerminalLesson {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly section: string
  readonly prose: ReadonlyArray<string>
  readonly code: string
  readonly effects: ReadonlyArray<TerminalEffectNode>
  readonly relatedExercise?: string
}

export interface ExerciseEntry {
  readonly id: string
  readonly moduleId: string
  readonly slug: string
  readonly title: string
  readonly dirPath: string
  readonly hasTests: boolean
}

export interface PlaybookCheckpoint {
  readonly title: string
  readonly body: string
}

export interface ExerciseModule {
  readonly id: string
  readonly label: string
  readonly exercises: ReadonlyArray<ExerciseEntry>
}

export interface ExerciseDetail {
  readonly entry: ExerciseEntry
  readonly playbookRaw: string
  readonly playbookIntro: string
  readonly playbookCheckpoints: ReadonlyArray<PlaybookCheckpoint>
  readonly readme: string
  readonly prompt: string
  readonly exerciseCode: string
  readonly solutionCode: string
  readonly hints: ReadonlyArray<string>
  readonly completionCriteria: ReadonlyArray<string>
}
