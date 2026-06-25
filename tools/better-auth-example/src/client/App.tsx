import { useState, useEffect } from "react"
import { authClient } from "./auth.ts"
import { Login } from "./components/Login.tsx"
import { Signup } from "./components/Signup.tsx"
import { Dashboard } from "./components/Dashboard.tsx"

type View = "login" | "signup"
type Session = { user: { id: string; email: string; name: string } } | null

export function App() {
  const [session, setSession] = useState<Session>(null)
  const [isPending, setIsPending] = useState(true)
  const [view, setView] = useState<View>("login")

  const fetchSession = async () => {
    const result = await authClient.getSession()
    setSession(result.data)
    setIsPending(false)
  }

  useEffect(() => {
    fetchSession()
  }, [])

  if (isPending) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    )
  }

  if (session?.user) {
    return <Dashboard session={session} onSignOut={() => setSession(null)} />
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        {view === "login" ? (
          <Login onSwitchToSignup={() => setView("signup")} onSuccess={fetchSession} />
        ) : (
          <Signup onSwitchToLogin={() => setView("login")} onSuccess={fetchSession} />
        )}
      </div>
    </div>
  )
}
