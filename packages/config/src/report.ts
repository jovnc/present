import { isNode, isScalar, type LineCounter, type Pair } from "yaml";

export type ConfigError = { message: string; line: number | null };

export type UnsupportedKey = { key: string; line: number | null };

export class Report {
  readonly errors: ConfigError[] = [];
  readonly unsupported: UnsupportedKey[] = [];

  constructor(private readonly lines: LineCounter) {}

  error(message: string, at: unknown) {
    this.errors.push({ message, line: this.lineOf(at) });
  }

  unsupportedKey(key: string, at: unknown) {
    this.unsupported.push({ key, line: this.lineOf(at) });
  }

  private lineOf(at: unknown): number | null {
    return isNode(at) && at.range ? this.lines.linePos(at.range[0]).line : null;
  }
}

export function keyText(pair: Pair): string {
  return isScalar(pair.key) ? String(pair.key.value) : String(pair.key);
}
