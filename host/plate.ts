// Capture a short 2D study on openMOG's eval lane in the same baked plate
// format used by the native Studio compositor. Frames are sampled by timestamp.
export async function capture(
  canvas: HTMLCanvasElement,
  draw: (time: number) => void,
  seconds: number,
  fps: number,
) {
  const w = canvas.width,
    h = canvas.height,
    frames = Math.round(seconds * fps);
  const codec = 'avc1.640033',
    parts: BlobPart[] = [],
    chunks: number[][] = [];
  let description: string | undefined,
    off = 0,
    failed: Error | undefined;
  const encoder = new VideoEncoder({
    output(packet, meta) {
      const b = new Uint8Array(packet.byteLength);
      packet.copyTo(b);
      chunks.push([packet.type === 'key' ? 1 : 0, packet.timestamp, off, b.length]);
      parts.push(b);
      off += b.length;
      const config = meta?.decoderConfig?.description;
      if (!description && config)
        description = btoa(String.fromCharCode(...new Uint8Array(config as ArrayBuffer)));
    },
    error(e) {
      failed = e;
    },
  });
  encoder.configure({
    codec,
    width: w,
    height: h,
    framerate: fps,
    bitrate: 26000000,
    latencyMode: 'realtime',
  });
  try {
    for (let i = 0; i < frames; i++) {
      if (failed) throw failed;
      draw(i / fps);
      const vf = new VideoFrame(canvas, {
        timestamp: Math.round((i * 1e6) / fps),
        duration: Math.round(1e6 / fps),
      });
      try {
        encoder.encode(vf, { keyFrame: i % (2 * fps) === 0 || i === frames - 1 });
      } finally {
        vf.close();
      }
      if (encoder.encodeQueueSize > 5) await encoder.flush();
    }
    await encoder.flush();
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
  if (failed) throw failed;
  if (chunks.length !== frames || !description)
    throw Error('Incomplete encoded plate: ' + chunks.length + ' of ' + frames);
  const head = new TextEncoder().encode(JSON.stringify({ codec, description, w, h, fps, frames, chunks }));
  const len = new DataView(new ArrayBuffer(4));
  len.setUint32(0, head.byteLength, true);
  const reader = new FileReader();
  return new Promise<string>((resolve, reject) => {
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(new Blob([len, head, ...parts], { type: 'application/octet-stream' }));
  });
}
