import { wrapText } from "../lib/format-text.ts"
import { TUI, panelStyle } from "../theme.ts"

export function ScreenHeader({ title }: { title: string; help: string }) {
  return (
    <box
      style={{
        flexDirection: "row",
        gap: 1,
        marginBottom: 1,
        border: true,
        padding: 1,
        ...panelStyle,
      }}
    >
      <text fg={TUI.success}>o</text>
      <text fg={TUI.primary}>{title}</text>
    </box>
  )
}

export function DetailPanel({
  lines,
  accent = "#7dcfff",
  meta,
}: {
  lines: ReadonlyArray<string>
  accent?: string
  meta?: ReadonlyArray<string>
}) {
  return (
    <box style={{ flexDirection: "column", marginTop: 1, border: true, padding: 1, ...panelStyle }}>
      {lines.flatMap((line) => wrapText(line, 76)).map((line, i) => (
        <text key={`d-${i}`} fg={accent}>
          {line}
        </text>
      ))}
      {meta?.map((line, i) => (
        <text key={`m-${i}`} fg={TUI.muted}>
          {line}
        </text>
      ))}
    </box>
  )
}
