import { FileMetadata, TransferMessage } from "./sender";

export class FileReceiver {
  private metadata: FileMetadata | null = null;
  private totalChunks: number = 0;
  private receivedChunks: ArrayBuffer[] = [];
  private onProgress: (progress: number) => void;
  private onComplete: (file: Blob, metadata: FileMetadata) => void;

  constructor(
    onProgress: (progress: number) => void,
    onComplete: (file: Blob, metadata: FileMetadata) => void
  ) {
    this.onProgress = onProgress;
    this.onComplete = onComplete;
  }

  handleData(data: any) {
    if (typeof data === "string") {
      try {
        const message = JSON.parse(data);
        if (message.type === "header") {
          this.metadata = message.metadata;
          this.totalChunks = message.totalChunks;
          this.receivedChunks = [];
          this.onProgress(0);
          console.log("Received header:", this.metadata);
        } else if (message.type === "complete") {
          this.finalize();
        }
      } catch (e) {
        console.error("Error parsing message:", e);
      }
    } else {
      // It's a chunk (ArrayBuffer)
      this.receivedChunks.push(data);
      const progress = (this.receivedChunks.length / this.totalChunks) * 100;
      this.onProgress(progress);
    }
  }

  private finalize() {
    if (!this.metadata) return;

    const blob = new Blob(this.receivedChunks, { type: this.metadata.type });
    this.onComplete(blob, this.metadata);
    
    // Reset for next transfer
    this.metadata = null;
    this.receivedChunks = [];
  }
}
