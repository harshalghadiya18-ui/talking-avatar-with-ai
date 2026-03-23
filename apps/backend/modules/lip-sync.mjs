import { convertTextToSpeech as elevenLabsTTS } from "./elevenLabs.mjs";
import { convertTextToSpeech as localTTS } from "./localTTS.mjs";
import { getPhonemes } from "./rhubarbLipSync.mjs";
import { readJsonTranscript, audioFileToBase64 } from "../utils/files.mjs";
import fs from "node:fs/promises";
import dotenv from "dotenv";

dotenv.config();

const MAX_RETRIES = 10;
const RETRY_DELAY = 0;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const lipSync = async ({ messages }) => {
  await Promise.all(
    messages.map(async (message, index) => {
      const isLocal = !process.env.ELEVEN_LABS_API_KEY || process.env.ELEVEN_LABS_API_KEY.includes("YOUR_");
      const fileName = `audios/message_${index}.${isLocal ? "wav" : "mp3"}`;

      for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        try {
          if (isLocal) {
            await localTTS({ text: message.text, fileName });
          } else {
            await elevenLabsTTS({ text: message.text, fileName });
          }
          await delay(RETRY_DELAY);
          break;
        } catch (error) {
          if (error.response && error.response.status === 429 && attempt < MAX_RETRIES - 1) {
            await delay(RETRY_DELAY);
          } else {
            console.error(`Error in TTS for message ${index}:`, error.message);
            // Don't throw, let it continue so it can at least show text
            break;
          }
        }
      }
      console.log(`Message ${index} converted to speech (${isLocal ? "local" : "ElevenLabs"})`);
    })
  );

  await Promise.all(
    messages.map(async (message, index) => {
      const isLocal = !process.env.ELEVEN_LABS_API_KEY || process.env.ELEVEN_LABS_API_KEY.includes("YOUR_");
      const extension = isLocal ? "wav" : "mp3";
      const fileName = `audios/message_${index}.${extension}`;

      try {
        // Check if the audio file exists before proceeding
        await fs.access(fileName);

        await getPhonemes({ message: index });
        message.audio = await audioFileToBase64({ fileName });
        message.lipsync = await readJsonTranscript({ fileName: `audios/message_${index}.json` });
        message.audioMimeType = isLocal ? "audio/wav" : "audio/mpeg";
      } catch (error) {
        if (error.code === "ENOENT") {
          console.error(`Missing file for message ${index}: ${error.path}. Check API keys, ffmpeg, or Rhubarb.`);
        } else {
          console.error(`Error processing message ${index}:`, error);
        }
      }
    })
  );

  return messages;
};

export { lipSync };
