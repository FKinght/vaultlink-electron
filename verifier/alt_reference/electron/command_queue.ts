// All IPC producers enqueue here. The next operation starts only after the
// previous persistence and view publication finish, even on I/O rejection.
export class CommandQueue {
  private tail = Promise.resolve()

  run<T>(operation: () => Promise<T>): Promise<T> {
    const output = this.tail.then(operation)
    this.tail = output.then(() => undefined, () => undefined)
    return output
  }
}
