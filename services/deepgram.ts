/**
 * Deepgram Service for Speech-to-Text (ASR)
 */

export const transcribeAudio = async (audioBlob: Blob): Promise<string> => {
  const apiKey = process.env.DEEPGRAM_API_KEY;
  if (!apiKey) {
    throw new Error("Missing DEEPGRAM_API_KEY");
  }

  try {
    const response = await fetch('https://api.deepgram.com/v1/listen?model=nova-2&smart_format=true', {
      method: 'POST',
      headers: {
        'Authorization': `Token ${apiKey}`,
        'Content-Type': audioBlob.type, 
      },
      body: audioBlob,
    });

    if (!response.ok) {
        const err = await response.json();
        throw new Error(`Deepgram API Error: ${err.err_code || response.statusText}`);
    }

    const data = await response.json();
    
    // Deepgram JSON structure: results.channels[0].alternatives[0].transcript
    const transcript = data.results?.channels?.[0]?.alternatives?.[0]?.transcript;

    if (!transcript) {
        return ""; // No speech detected
    }

    return transcript;

  } catch (error) {
    console.error("Deepgram Transcription Error:", error);
    throw error;
  }
};