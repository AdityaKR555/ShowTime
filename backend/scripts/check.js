const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ignored = new Set(["node_modules", ".git"]);
const files = [];

const walk = (folder) => {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const fullPath = path.join(folder, entry.name);
    if (entry.isDirectory()) walk(fullPath);
    else if (entry.name.endsWith(".js")) files.push(fullPath);
  }
};

walk(path.join(__dirname, ".."));

for (const file of files) {
  execFileSync(process.execPath, ["--check", file], { stdio: "inherit" });
}

console.log(`Syntax check passed for ${files.length} JavaScript files.`);
