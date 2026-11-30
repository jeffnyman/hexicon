import { spawn } from "node:child_process";
import * as vscode from "vscode";

export interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

let channel: vscode.OutputChannel | undefined;

/** The "Hexicon" output channel, where every run is shown. */
export function outputChannel(): vscode.OutputChannel {
  channel ??= vscode.window.createOutputChannel("Hexicon");
  return channel;
}

/** An argument quoted for showing; the program is given it unquoted. */
function show(arg: string): string {
  return /[\s"]/.test(arg) ? `"${arg.replace(/"/g, '\\"')}"` : arg;
}

/**
 * Run the hexicon program, showing its command line and what it writes in
 * the output channel (unless quiet), and resolve with its exit code and its
 * output and error output, apart.
 */
export function runHexicon(
  program: string,
  args: string[],
  cwd: string,
  options: { quiet?: boolean; token?: vscode.CancellationToken } = {},
): Promise<RunResult> {
  const out = outputChannel();
  if (!options.quiet) {
    out.appendLine(`$ ${show(program)} ${args.map(show).join(" ")}`);
  }
  return new Promise((resolve, reject) => {
    const stdout: string[] = [];
    const stderr: string[] = [];
    const child = spawn(program, args, { cwd, windowsHide: true });
    const collect = (into: string[]) => (data: Buffer) => {
      const text = data.toString("utf8");
      into.push(text);
      if (!options.quiet) {
        out.append(text);
      }
    };
    child.stdout.on("data", collect(stdout));
    child.stderr.on("data", collect(stderr));
    child.on("error", reject);
    child.on("close", (code) => {
      resolve({
        code: code ?? -1,
        stdout: stdout.join(""),
        stderr: stderr.join(""),
      });
    });
    options.token?.onCancellationRequested(() => child.kill());
  });
}
