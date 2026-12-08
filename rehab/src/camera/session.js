const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
const stopTracks = stream => stream?.getTracks().forEach(track => track.stop());

// getUserMedia 不能被真正取消：串行化请求，并立即停止取消之后才到达的流。
export class CameraSession {
  constructor(acquire, { wait = delay, settleMs = 500 } = {}) {
    this.acquire = acquire;
    this.wait = wait;
    this.settleMs = settleMs;
    this.generation = 0;
    this.active = null;
    this.tail = Promise.resolve();
    this.hasRequested = false;
  }
  stop() {
    this.generation++;
    stopTracks(this.active);
    this.active = null;
  }
  open(deviceId = '') {
    this.stop();
    const generation = this.generation;
    const operation = this.tail.then(async () => {
      if (generation !== this.generation) return null;
      if (this.hasRequested) await this.wait(this.settleMs);
      if (generation !== this.generation) return null;
      this.hasRequested = true;
      const stream = await this.acquire(deviceId);
      if (generation !== this.generation) { stopTracks(stream); return null; }
      this.active = stream;
      return stream;
    });
    this.tail = operation.then(() => undefined, () => undefined);
    return operation;
  }
}
