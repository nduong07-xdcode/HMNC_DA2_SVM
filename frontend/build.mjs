import { copyFile, cp, mkdir, rm, writeFile } from "node:fs/promises";

const api = new URL(process.env.API_BASE_URL);
if (api.protocol !== "https:" || api.username || api.password) {
  throw new Error("API_BASE_URL must be the HTTPS origin of the DA2 backend");
}
await mkdir("dist/images", { recursive: true });
await rm("dist/auth.js", { force: true });
for (const file of ["index.html", "style.css", "history.js", "app.js", "statistics.js", "prediction.js", "images/LogoND.png"]) {
  await copyFile(file, "dist/" + file);
}
await cp("login", "dist/login", { recursive: true });
await writeFile("dist/config.js", "const API_BASE_URL = " + JSON.stringify(api.origin) + ";\n");
