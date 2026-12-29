import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import {
  prioritizeTasks,
  planSchedule,
  getRecommendations,
  getContextReminder,
  generateCalendarEvents,
  deconstructGoal,
  processVoiceTranscription,
  planAutonomousGoal
} from "./src/geminiService";

dotenv.config({ path: [".env.local", ".env"] });

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}

async function startServer() {
  const app = express();
  const configuredPort = Number(process.env.PORT);
  const PORT = Number.isInteger(configuredPort) && configuredPort > 0 && configuredPort <= 65535
    ? configuredPort
    : 3000;

  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "Last Minute Life Saver backend is live." });
  });

  const checkApiKey = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      return res.status(500).json({
        error: "Gemini API key is not configured. Please add it to your Secrets under Settings in AI Studio."
      });
    }
    next();
  };

  app.post("/api/prioritize", checkApiKey, async (req, res) => {
    try {
      const { tasks } = req.body;
      if (!Array.isArray(tasks)) {
        return res.status(400).json({ error: "tasks parameter must be an array" });
      }
      const result = await prioritizeTasks(tasks);
      res.json(result);
    } catch (error: unknown) {
      console.error("Error prioritizing tasks:", error);
      res.status(500).json({ error: getErrorMessage(error) });
    }
  });

  app.post("/api/planner", checkApiKey, async (req, res) => {
    try {
      const { tasks, routine, preferences, availableTime, currentTime } = req.body;
      if (!Array.isArray(tasks)) {
        return res.status(400).json({ error: "tasks parameter must be an array" });
      }
      const result = await planSchedule({ tasks, routine, preferences, availableTime, currentTime });
      res.json(result);
    } catch (error: unknown) {
      console.error("Error planning schedule:", error);
      res.status(500).json({ error: getErrorMessage(error) });
    }
  });

  app.post("/api/recommendations", checkApiKey, async (req, res) => {
    try {
      const { workingStyle, painPoints, dailyHabits } = req.body;
      if (!workingStyle || !painPoints || !dailyHabits) {
        return res.status(400).json({ error: "workingStyle, painPoints, and dailyHabits parameters are required" });
      }
      const result = await getRecommendations({ workingStyle, painPoints, dailyHabits });
      res.json(result);
    } catch (error: unknown) {
      console.error("Error generating recommendations:", error);
      res.status(500).json({ error: getErrorMessage(error) });
    }
  });

  app.post("/api/context-reminders", checkApiKey, async (req, res) => {
    try {
      const { environment, currentTime, focusMode, deviceState, pendingTasks } = req.body;
      if (!Array.isArray(pendingTasks)) {
        return res.status(400).json({ error: "pendingTasks parameter must be an array" });
      }
      const result = await getContextReminder({ environment, currentTime, focusMode, deviceState, pendingTasks });
      res.json(result);
    } catch (error: unknown) {
      console.error("Error generating reminder:", error);
      res.status(500).json({ error: getErrorMessage(error) });
    }
  });

  app.post("/api/calendar-events", checkApiKey, async (req, res) => {
    try {
      const { tasks } = req.body;
      if (!Array.isArray(tasks)) {
        return res.status(400).json({ error: "tasks parameter must be an array" });
      }
      const result = await generateCalendarEvents(tasks);
      res.json(result);
    } catch (error: unknown) {
      console.error("Error generating calendar events:", error);
      res.status(500).json({ error: getErrorMessage(error) });
    }
  });

  app.post("/api/habit-architect", checkApiKey, async (req, res) => {
    try {
      const { goal, streak } = req.body;
      if (typeof goal !== "string" || !goal.trim()) {
        return res.status(400).json({ error: "goal parameter is required" });
      }
      if (streak !== undefined && (typeof streak !== "number" || !Number.isInteger(streak) || streak < 0)) {
        return res.status(400).json({ error: "streak parameter must be a non-negative integer" });
      }
      const result = await deconstructGoal({ goal, streak: streak || 0 });
      res.json(result);
    } catch (error: unknown) {
      console.error("Error deconstructing goal:", error);
      res.status(500).json({ error: getErrorMessage(error) });
    }
  });

  app.post("/api/voice-assistant", checkApiKey, async (req, res) => {
    try {
      const { transcription } = req.body;
      if (typeof transcription !== "string" || !transcription.trim()) {
        return res.status(400).json({ error: "transcription parameter is required" });
      }
      const resultText = await processVoiceTranscription(transcription.trim());
      res.json({ response: resultText });
    } catch (error: unknown) {
      console.error("Error processing voice prompt:", error);
      res.status(500).json({ error: getErrorMessage(error) });
    }
  });

  app.post("/api/autonomous-agent", checkApiKey, async (req, res) => {
    try {
      const { goal } = req.body;
      if (typeof goal !== "string" || !goal.trim()) {
        return res.status(400).json({ error: "goal parameter is required" });
      }
      const result = await planAutonomousGoal(goal.trim());
      res.json(result);
    } catch (error: unknown) {
      console.error("Error creating autonomous roadmap:", error);
      res.status(500).json({ error: getErrorMessage(error) });
    }
  });

  app.use("/api", (req, res) => {
    res.status(404).json({ error: "API endpoint not found" });
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.use((error: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
    void req;
    void next;
    if (error instanceof SyntaxError) {
      return res.status(400).json({ error: "Invalid JSON request body" });
    }
    console.error("Unhandled server error:", error);
    return res.status(500).json({ error: "An unexpected server error occurred" });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((error: unknown) => {
  console.error("Failed to start server:", error);
  process.exitCode = 1;
});
