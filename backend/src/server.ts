import "dotenv/config";

import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { initializeSentry } from "./config/sentry.js";
import { initializeTelemetry } from "./config/telemetry.js";
import { logger } from "./utils/logger.js";

const telemetry = initializeTelemetry();

initializeSentry();

const PORT = process.env.PORT || 5000;

const shutdown = async (signal: string) => {
  logger.info({ signal }, "Shutdown signal received");

  await telemetry.shutdown();

  process.exit(0);
};

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();

    app.listen(PORT, () => {
      logger.info(
        {
          port: PORT,
          environment: process.env.NODE_ENV || "development",
        },
        "Server started",
      );
    });
  } catch (error) {
    logger.error(
      {
        error,
      },
      "Failed to start server",
    );

    process.exit(1);
  }
};

void startServer();
