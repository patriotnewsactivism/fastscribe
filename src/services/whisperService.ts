export const transcribeAudio = async (
  audioBlob: Blob,
  onProgress?: (status: 'uploading' | 'processing', progress: number) => void
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("audio", audioBlob, "audio.mp3");

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/transcribe", true);

    let simulationStarted = false;
    // Track upload progress to our server
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const percentComplete = Math.round((event.loaded / event.total) * 100);
        onProgress('uploading', percentComplete);
        
        // Once upload is complete, switch to processing state
        if (percentComplete >= 100 && !simulationStarted) {
          simulationStarted = true;
          onProgress('processing', 0);
          simulateProcessingProgress(onProgress);
        }
      }
    };

    xhr.onload = () => {
      isProcessingComplete = true; // Stop the simulation
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          resolve(data.text);
        } catch (err) {
          reject(new Error("Invalid response from server"));
        }
      } else {
        try {
          const errorData = JSON.parse(xhr.responseText);
          reject(new Error(errorData.error || "Transcription failed"));
        } catch (err) {
          reject(new Error("Transcription failed"));
        }
      }
    };

    xhr.onerror = () => {
      isProcessingComplete = true;
      reject(new Error("Network error occurred during transcription"));
    };

    xhr.send(formData);
  });
};

// Global flag to stop the simulation when the actual response arrives
let isProcessingComplete = false;

function simulateProcessingProgress(onProgress: (status: 'uploading' | 'processing', progress: number) => void) {
  isProcessingComplete = false;
  let currentProgress = 0;
  
  // Simulate progress that slows down as it gets closer to 99%
  // This is a common UX pattern for indeterminate AI processing times
  const interval = setInterval(() => {
    if (isProcessingComplete) {
      clearInterval(interval);
      return;
    }
    
    // Calculate remaining distance to 99
    const remaining = 99 - currentProgress;
    
    // Add a random amount based on how much is left (slows down over time)
    // Starts fast, gets very slow near the end
    const increment = Math.max(0.1, Math.random() * (remaining / 10));
    
    currentProgress += increment;
    
    if (currentProgress > 99) currentProgress = 99;
    
    onProgress('processing', Math.round(currentProgress));
  }, 500);
}
