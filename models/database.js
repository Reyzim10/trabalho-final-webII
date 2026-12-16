import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const emptyState = () => ({ users: [], books: [], loans: [] });

export class Database {
  constructor(filePath) {
    this.filePath = filePath;
    this.state = null;
    this.queue = Promise.resolve();
  }

  async initialize() {
    if (this.state) return;

    await mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      const contents = await readFile(this.filePath, "utf8");
      this.state = JSON.parse(contents);
      if (!this.state.users || !this.state.books || !this.state.loans) {
        throw new Error("Arquivo de dados da biblioteca inválido.");
      }
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      this.state = emptyState();
      await this.persist(this.state);
    }
  }

  async read(callback) {
    await this.queue;
    await this.initialize();
    return callback(structuredClone(this.state));
  }

  async transaction(callback) {
    const operation = this.queue.then(async () => {
      await this.initialize();
      const nextState = structuredClone(this.state);
      const result = await callback(nextState);
      await this.persist(nextState);
      this.state = nextState;
      return result;
    });
    this.queue = operation.catch(() => {});
    return operation;
  }

  async persist(state) {
    const temporaryPath = `${this.filePath}.${randomUUID()}.tmp`;
    await writeFile(temporaryPath, JSON.stringify(state, null, 2), "utf8");
    await rename(temporaryPath, this.filePath);
  }
}
