import { useEffect, useState } from "react"
import { signOut } from "../auth.ts"

interface UserProfile {
  id: string
  email: string
  name: string | null
  image: string | null
  createdAt: string
  updatedAt: string
}

interface DashboardProps {
  session: { user: { id: string; email: string; name: string } }
  onSignOut: () => void
}

export function Dashboard({ session, onSignOut }: DashboardProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchProfile() {
      try {
        const response = await fetch("/api/me")
        if (!response.ok) {
          throw new Error("Failed to fetch profile")
        }
        const data = await response.json()
        setProfile(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred")
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [])

  async function handleSignOut() {
    await signOut()
    onSignOut()
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">Dashboard</h1>
          <button
            onClick={handleSignOut}
            className="text-gray-600 hover:text-gray-900 font-medium"
          >
            Sign Out
          </button>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Your Profile
          </h2>

          {loading && <p className="text-gray-600">Loading profile...</p>}

          {error && (
            <div className="text-red-600 bg-red-50 p-3 rounded-md">{error}</div>
          )}

          {profile && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                {profile.image ? (
                  <img
                    src={profile.image}
                    alt={profile.name ?? "Profile"}
                    className="w-16 h-16 rounded-full"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center">
                    <span className="text-2xl text-gray-500">
                      {(profile.name ?? profile.email).charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-medium text-gray-900">
                    {profile.name ?? "No name set"}
                  </h3>
                  <p className="text-gray-600">{profile.email}</p>
                </div>
              </div>

              <div className="border-t pt-4 mt-4">
                <h4 className="text-sm font-medium text-gray-500 mb-2">
                  Account Details
                </h4>
                <dl className="space-y-2">
                  <div className="flex gap-2">
                    <dt className="text-gray-500">User ID:</dt>
                    <dd className="text-gray-900 font-mono text-sm">
                      {profile.id}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="text-gray-500">Created:</dt>
                    <dd className="text-gray-900">
                      {new Date(profile.createdAt).toLocaleDateString()}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Session Info
          </h2>
          {session && (
            <pre className="bg-gray-100 p-4 rounded-md overflow-x-auto text-sm">
              {JSON.stringify(session, null, 2)}
            </pre>
          )}
        </div>
      </main>
    </div>
  )
}
