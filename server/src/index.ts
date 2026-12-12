import { app } from "./app";
import { isSqlLogEnabled } from "./application/database";
import { serverLogger } from "./utils/logger";

const port = Number(Bun.env.PORT ?? 3001);
app.listen(port);

const host = app.server?.hostname ?? "localhost";
const activePort = app.server?.port ?? port;

serverLogger.banner({
  url: `http://${host}:${activePort}`,
  env: Bun.env.NODE_ENV ?? "development",
  sqlEnabled: isSqlLogEnabled(),
});

export default app;
