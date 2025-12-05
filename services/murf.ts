import { decode, decodeAudioData } from './utils';

/**
 * Murf.ai Service for Text-to-Speech (TTS)
 */

// Mapping of Voice IDs. 'en-US-terrell' is often a good deep male voice, 
// 'en-US-cooper' is a standard male voice.
// You can change this to a specific ID if you have one from the Murf Studio.
const VOICE_ID = 'en-US-terrell'; 

export const generateSpeech = async (text: string, audioContext: AudioContext): Promise<AudioBuffer> => {
  const apiKey = process.env.MURF_API_KEY;
  if (!apiKey) {
    throw new Error("Missing MURF_API_KEY");
  }

  try {
    // Note: This endpoint assumes the standard Murf API v1 generation structure.
    // If you are using a specific Hackathon endpoint, replace the URL.
    const response = await fetch('https://api.murf.ai/v1/speech/generate', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        voiceId: VOICE_ID,
        text: text,
        style: 'General',
        rate: 0,
        pitch: 0,
        sampleRate: 24000,
        format: 'MP3',
        channel: 'MONO',
        encodeAsBase64: true 
      }),
    });

    if (!response.ok) {
        // Fallback for demo purposes if API key is invalid or quota exceeded
        console.error("Murf API request failed", response.statusText);
        throw new Error(`Murf API Error: ${response.statusText}`);
    }

    const data = await response.json();

    // Murf returns either a URL (audioFile) or base64 (encodedAudio) depending on config
    let audioData: Uint8Array;

    if (data.encodedAudio) {
        audioData = decode(data.encodedAudio);
    } else if (data.audioFile) {
        // Fetch the file from the URL provided
        const fileResponse = await fetch(data.audioFile);
        const arrayBuffer = await fileResponse.arrayBuffer();
        audioData = new Uint8Array(arrayBuffer);
    } else {
        throw new Error("Murf API did not return audio data.");
    }

    // Decode audio for the Web Audio API
    return await decodeAudioData(audioData, audioContext, 24000, 1);

  } catch (error) {
    console.error("Murf TTS Error:", error);
    throw error;
  }
};