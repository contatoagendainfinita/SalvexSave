export type AudioExtractionStage = 'downloading' | 'decoding' | 'encoding' | 'done';

export interface AudioExtractionResult {
  blob: Blob;
  filename: string;
  durationSec: number;
  sizeBytes: number;
  bitrateKbps: number;
}

function floatToInt16(input: Float32Array): Int16Array {
  const output = new Int16Array(input.length);
  for (let i = 0; i < input.length; i += 1) {
    const s = Math.max(-1, Math.min(1, input[i]));
    output[i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
  }
  return output;
}

export async function extractMp3FromMediaToken(
  mediaToken: string,
  mp3Filename: string,
  bitrateKbps = 128,
  onProgress?: (stage: AudioExtractionStage, percent: number) => void
): Promise<AudioExtractionResult> {
  onProgress?.('downloading', 5);

  const response = await fetch(`/api/media/${encodeURIComponent(mediaToken)}`, {
    method: 'GET',
  });
  if (!response.ok) {
    throw new Error('AUDIO_FETCH_FAILED');
  }

  const totalBytes = Number(response.headers.get('content-length') || 0);
  let arrayBuffer: ArrayBuffer;

  if (response.body) {
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.byteLength;
        if (totalBytes > 0) {
          onProgress?.('downloading', Math.min(35, 5 + Math.round((received / totalBytes) * 30)));
        }
      }
    }
    const merged = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    arrayBuffer = merged.buffer;
  } else {
    arrayBuffer = await response.arrayBuffer();
  }

  onProgress?.('decoding', 40);

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('AUDIO_CONTEXT_UNSUPPORTED');
  }

  const ctx = new AudioCtx();
  let audioBuffer: AudioBuffer;
  try {
    audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
  } catch {
    throw new Error('AUDIO_DECODE_FAILED');
  } finally {
    try {
      await ctx.close();
    } catch {
      // Ignore close errors.
    }
  }

  const channels = audioBuffer.numberOfChannels >= 2 ? 2 : 1;
  const sampleRate = audioBuffer.sampleRate;
  const leftPcm = floatToInt16(audioBuffer.getChannelData(0));
  const rightPcm = channels === 2 ? floatToInt16(audioBuffer.getChannelData(1)) : undefined;

  onProgress?.('encoding', 50);

  const { Mp3Encoder } = await import('@breezystack/lamejs');
  const encoder = new Mp3Encoder(channels, sampleRate, bitrateKbps);
  const blockSize = 1152;
  const mp3Parts: BlobPart[] = [];

  for (let i = 0; i < leftPcm.length; i += blockSize) {
    const leftChunk = leftPcm.subarray(i, i + blockSize);
    const rightChunk = rightPcm ? rightPcm.subarray(i, i + blockSize) : undefined;
    const encoded =
      channels === 2 ? encoder.encodeBuffer(leftChunk, rightChunk) : encoder.encodeBuffer(leftChunk);
    if (encoded.length > 0) {
      mp3Parts.push(new Uint8Array(encoded));
    }

    if ((i / blockSize) % 24 === 0) {
      const pct = 50 + Math.round((i / leftPcm.length) * 48);
      onProgress?.('encoding', Math.min(98, pct));
      await new Promise((resolve) => window.setTimeout(resolve, 0));
    }
  }

  const flushed = encoder.flush();
  if (flushed.length > 0) {
    mp3Parts.push(new Uint8Array(flushed));
  }

  const safeName = mp3Filename.toLowerCase().endsWith('.mp3')
    ? mp3Filename
    : `${mp3Filename.replace(/\.[^.]+$/, '')}.mp3`;
  const blob = new Blob(mp3Parts, { type: 'audio/mpeg' });
  onProgress?.('done', 100);

  return {
    blob,
    filename: safeName,
    durationSec: audioBuffer.duration,
    sizeBytes: blob.size,
    bitrateKbps,
  };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
}
