import { app } from "./app";
import { env } from "./config/env";
import { checkDatabaseConnection, pool } from "./config/db";

async function startServer(): Promise<void> {
  try {
    await checkDatabaseConnection();
    console.log("Connected to PostgreSQL successfully");

    const server = app.listen(env.PORT, () => {
      console.log(`EventHive API server running on port ${env.PORT}`);
    });

    const shutdown = async (): Promise<void> => {
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
