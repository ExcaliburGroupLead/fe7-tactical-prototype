import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const source = resolve(".local-reference/vendor/mgba");
const build = resolve(".local-reference/build/mgba-0.10.5");
const run = (command, args) => {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} failed: ${result.status}`);
};
await mkdir(".local-reference/vendor", { recursive: true });
if (!existsSync(source)) run("git", ["clone", "--depth", "1", "--branch", "0.10.5", "https://github.com/mgba-emu/mgba.git", source]);
const revision = spawnSync("git", ["-C", source, "rev-parse", "HEAD"], { encoding: "utf8" });
if (revision.status !== 0 || revision.stdout.trim() !== "26b7884bc25a5933960f3cdcd98bac1ae14d42e2") {
  throw new Error("Expected the pinned mGBA 0.10.5 source commit");
}
const cmakePresent = spawnSync("cmake", ["--version"], { stdio: "ignore" }).status === 0;
const cmakeCommand = cmakePresent ? "cmake" : "uv";
const cmakePrefix = cmakePresent ? [] : ["tool", "run", "--from", "cmake==4.4.4", "cmake"];
run(cmakeCommand, [...cmakePrefix, "-S", source, "-B", build, "-DLIBMGBA_ONLY=ON", "-DM_CORE_GB=OFF",
  "-DENABLE_SCRIPTING=OFF", "-DUSE_DEBUGGERS=OFF", "-DCMAKE_POLICY_VERSION_MINIMUM=3.5"]);
run(cmakeCommand, [...cmakePrefix, "--build", build, "-j", "8"]);
run("cc", ["-std=c11", "-Wall", "-Wextra", "-Werror",
  // glibc hides PATH_MAX under strict ISO C unless POSIX interfaces are enabled.
  ...(process.platform === "linux" ? ["-D_POSIX_C_SOURCE=200809L"] : []), "-I", `${source}/include`, "-I", `${build}/include`,
  "tools/reference/mgba-driver.c", `${build}/libmgba.a`, "-o", ".local-reference/mgba-driver", "-lpthread", "-lm",
  ...(process.platform === "darwin" ? ["-framework", "CoreFoundation"] : process.platform === "linux" ? ["-ldl"] : [])]);
console.log("Built the pinned mGBA research driver in .local-reference/mgba-driver");

