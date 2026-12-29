import { spawn } from "node:child_process";
import { get, PORT } from "./requests";

const isUp = () =>
  get("/robots.txt").then(
    (answer) => answer.ok,
    () => false,
  );

export default async function start(): Promise<() => void> {
  const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { stdio: "ignore" });
  for (let attempt = 0; attempt < 100 && !(await isUp()); attempt += 1) {
    await new Promise((done) => setTimeout(done, 200));
  }
  return () => {
    server.kill();
  };
}
