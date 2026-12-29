import React, { useState } from "react";
import { createRoot } from "react-dom/client";

const styles = `
  :root { font-family: Inter, system-ui, sans-serif; color: #e5e7eb; background: #111827; }
  * { box-sizing: border-box; }
  body { margin: 0; min-width: 320px; min-height: 100vh; }
  main { max-width: 720px; margin: 0 auto; padding: 48px 20px; }
  h1 { margin: 0 0 12px; }
  p { color: #9ca3af; }
  form { display: grid; gap: 12px; margin-top: 24px; }
  textarea { min-height: 140px; resize: vertical; border: 1px solid #374151; border-radius: 10px; padding: 12px; color: #f9fafb; background: #1f2937; }
  button { width: fit-content; border: 0; border-radius: 8px; padding: 10px 16px; font-weight: 700; color: white; background: #2563eb; cursor: pointer; }
  button:disabled { opacity: 0.6; cursor: wait; }
  pre { white-space: pre-wrap; border-radius: 10px; padding: 16px; background: #1f2937; }
`;

function App() {
  const [goal, setGoal] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  function getResponseError(data: unknown): string {
    if (typeof data === "object" && data !== null && "error" in data) {
      const error = (data as { error?: unknown }).error;
      if (typeof error === "string") return error;
    }
    return "Unable to generate a plan.";
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!goal.trim()) return;

    setLoading(true);
    setResult("");
    try {
      const response = await fetch("/api/autonomous-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal }),
      });
      const data: unknown = await response.json();
      setResult(response.ok
        ? JSON.stringify(data, null, 2)
        : getResponseError(data));
    } catch {
      setResult("Unable to contact the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <style>{styles}</style>
      <h1>Last Minute Life Saver</h1>
      <p>Turn an urgent goal into an actionable plan.</p>
      <form onSubmit={submit}>
        <label htmlFor="goal">What do you need to accomplish?</label>
        <textarea
          id="goal"
          value={goal}
          onChange={(event) => setGoal(event.target.value)}
          placeholder="Describe your goal..."
          required
          maxLength={4000}
        />
        <button type="submit" disabled={loading || !goal.trim()}>
          {loading ? "Creating plan..." : "Create plan"}
        </button>
      </form>
      {result && <pre>{result}</pre>}
    </main>
  );
}

const root = document.getElementById("root");
if (!root) {
  throw new Error("Missing #root element");
}

createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
