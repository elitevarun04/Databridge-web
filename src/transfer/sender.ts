export interface FileMetadata {
  name: string;
  size: number;
  type: string;
  lastModified: number;
}

export interface ChunkData {
  type: "chunk";
  index: number;
  data: ArrayBuffer;
}

export interface TransferHeader {
  type: "header";
  metadata: FileMetadata;
  totalChunks: number;
}

export interface TransferComplete {
  type: "complete";
}

export type TransferMessage = TransferHeader | ChunkData | TransferComplete;

export const CHUNK_SIZE = 256 * 1024; // 256 KB

export class FileSender {
  private peer: any;
  private file: File;
  private onProgress: (progress: number) => void;
  private isCancelled: boolean = false;

  constructor(peer: any, file: File, onProgress: (progress: number) => void) {
    this.peer = peer;
    this.file = file;
    this.onProgress = onProgress;
  }

  async send() {
    const totalChunks = Math.ceil(this.file.size / CHUNK_SIZE);
    
    // Send header
    const header: TransferHeader = {
      type: "header",
      metadata: {
        name: this.file.name,
        size: this.file.size,
        type: this.file.type,
        lastModified: this.file.lastModified,
      },
      totalChunks,
    };
    
    this.peer.send(JSON.stringify(header));

    for (let i = 0; i < totalChunks; i++) {
      if (this.isCancelled) break;

      const start = i * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, this.file.size);
      const chunk = await this.file.slice(start, end).arrayBuffer();

      // Simple-peer can send ArrayBuffer directly
      // We need to wrap it or send it in a way the receiver knows what it is.
      // For simplicity in this P2P context, we'll send the raw chunk after the header.
      // But to be robust, we should probably prefix it or use a protocol.
      // Let's use a simple protocol: send JSON for metadata, raw for chunks.
      
      // Wait for buffer to clear if needed (simple-peer handles some of this)
      // but for large files we should be careful.
      
      this.peer.send(chunk);
      
      this.onProgress(((i + 1) / totalChunks) * 100);
      
      // Wait for buffer to clear if it's getting too full
      // 16MB is a safe threshold for most browsers
      if (this.peer.bufferedAmount > 16 * 1024 * 1024) {
          await new Promise(resolve => {
              const check = () => {
                  if (this.peer.bufferedAmount < 1 * 1024 * 1024) {
                      resolve(null);
                  } else {
                      setTimeout(check, 50);
                  }
              };
              check();
          });
      }
    }

    if (!this.isCancelled) {
      this.peer.send(JSON.stringify({ type: "complete" }));
    }
  }

  cancel() {
    this.isCancelled = true;
  }
}
