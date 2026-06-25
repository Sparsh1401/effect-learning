import { createCliRenderer } from "@opentui/core"
import { createRoot } from "@opentui/react"
import { App } from "./App.tsx"
import { getInitialLessonId } from "./catalog.ts"

const renderer = await createCliRenderer({ exitOnCtrlC: true, clearOnShutdown: true })
const root = createRoot(renderer)

const quit = () => {
  root.unmount()
  renderer.destroy()
}

root.render(<App initialId={getInitialLessonId(process.argv.slice(2))} onQuit={quit} />)
