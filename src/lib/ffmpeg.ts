import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL, fetchFile } from '@ffmpeg/util';

let ffmpeg: FFmpeg | null = null;

export const loadFFmpeg = async () => {
  if (ffmpeg) return ffmpeg;
  ffmpeg = new FFmpeg();
  
  const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
  
  ffmpeg.on('log', ({ message }) => {
    console.log('[FFmpeg]', message);
  });

  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
  });
  
  return ffmpeg;
};

export const extractAudio = async (
  videoFile: File, 
  onProgress?: (progress: number) => void,
  onStatus?: (status: 'initializing' | 'extracting') => void
): Promise<Blob> => {
  if (onStatus) onStatus('initializing');
  const ffmpegInstance = await loadFFmpeg();
  
  if (onStatus) onStatus('extracting');
  
  const progressCallback = ({ progress }: { progress: number }) => {
    if (onProgress && typeof progress === 'number' && !isNaN(progress)) {
      // Ensure progress is between 0 and 1
      onProgress(Math.max(0, Math.min(1, progress)));
    }
  };
  
  ffmpegInstance.on('progress', progressCallback);
  
  const inputName = 'input.mp4';
  const outputName = 'output.mp3';
  
  // Write the file to FFmpeg's virtual file system
  await ffmpegInstance.writeFile(inputName, await fetchFile(videoFile));
  
  // Run the FFmpeg command to extract audio
  await ffmpegInstance.exec([
    '-i', inputName,
    '-vn', // Disable video
    '-acodec', 'libmp3lame', // Use MP3 codec
    '-q:a', '2', // Quality setting (0-9, lower is better)
    outputName
  ]);
  
  // Read the result
  const data = await ffmpegInstance.readFile(outputName);
  
  // Clean up
  await ffmpegInstance.deleteFile(inputName);
  await ffmpegInstance.deleteFile(outputName);
  ffmpegInstance.off('progress', progressCallback);
  
  // Return as a Blob
  return new Blob([(data as Uint8Array).buffer], { type: 'audio/mpeg' });
};
