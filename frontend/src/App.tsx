import { useEffect, useState } from "react";
import { env } from "@/config/env";

type HealthResponse = {
  status: string;
  database: string;
};

function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${env.apiBaseUrl}/health`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<HealthResponse>;
      })
      .then(setHealth)
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold">DSWD OJT DTR System</h1>
        <p className="mt-1 text-sm text-slate-500">Phase 0 connection check</p>
        <div className="mt-4 rounded-lg border p-3 text-sm">
          {error && <p className="text-red-600">API error: {error}</p>}
          {!error && !health && (
            <p className="text-slate-500">Checking API...</p>
          )}
          {health && (
            <p className="text-green-700">
              API: <strong>{health.status}</strong> — DB:{" "}
              <strong>{health.database}</strong>
            </p>
          )}
        </div>
      </div>
    </main>
  );
}

export default App;
