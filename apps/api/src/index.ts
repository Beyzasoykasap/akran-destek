import { createApp } from "./app";
import { env } from "./env";

const app = createApp();

const server = app.listen(env.API_PORT, env.API_HOST, () => {
  console.log(`API listening on http://${env.API_HOST}:${env.API_PORT}`);
});

server.on("error", (e: NodeJS.ErrnoException) => {
  if (e.code === "EADDRINUSE") {
    console.error(`\nPort ${env.API_PORT} kullanımda. Uygulama zaten çalışıyor olabilir; açık pencereyi kapatıp yeniden deneyin.`);
    process.exit(1);
  }
  throw e;
});
