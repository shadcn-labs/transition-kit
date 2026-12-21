const useColor =
  process.stdout.isTTY && !process.env.NO_COLOR && process.env.TERM !== "dumb";

const paint = (code: number) => (text: string) =>
  useColor ? `\u001B[${code}m${text}\u001B[0m` : text;

export const bold = paint(1);
export const dim = paint(2);
export const red = paint(31);
export const green = paint(32);
export const yellow = paint(33);
export const cyan = paint(36);

export const log = {
  error: (message: string) => console.error(`${red("✖")} ${message}`),
  info: (message: string) => console.log(message),
  step: (message: string) => console.log(`${cyan("›")} ${message}`),
  success: (message: string) => console.log(`${green("✔")} ${message}`),
  warn: (message: string) => console.warn(`${yellow("!")} ${message}`),
};

export class CliError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CliError";
  }
}
