import { env } from "./config/env.js";
import prisma from "./config/prisma.js";
import app from "./app.js";

const server = app.listen(env.port, () => {
  console.log(`JobPilot backend running on port ${env.port} (${env.nodeEnv})`);
});

const shutdown = async (signal: string) => {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
