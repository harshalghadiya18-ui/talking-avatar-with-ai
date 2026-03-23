import { execCommand } from "../utils/files.mjs";
import fs from "node:fs";
import fsp from "node:fs/promises";

const getPhonemes = async ({ message }) => {
  try {
    const time = new Date().getTime();
    console.log(`Starting conversion for message ${message}`);
    const wavFile = `audios/message_${message}.wav`;
    const mp3File = `audios/message_${message}.mp3`;

    // If the WAV file doesn't exist but the MP3 does, convert it
    try {
      await fsp.access(wavFile);
      console.log(`WAV file for message ${message} already exists, skipping conversion.`);
    } catch (e) {
      if (fs.existsSync(mp3File)) {
        console.log(`Converting MP3 to WAV for message ${message}`);
        await execCommand({
          command: `ffmpeg -y -i ${mp3File} ${wavFile}`,
        });
      } else {
        console.error(`No audio file found for message ${message} to process with Rhubarb.`);
        return;
      }
    }

    console.log(`Starting Rhubarb for message ${message}`);
    const rhubarbExecutable = process.platform === "win32" ? "bin\\rhubarb.exe" : "./bin/rhubarb";
    
    if (!fs.existsSync(rhubarbExecutable)) {
      console.error(`Rhubarb executable not found at ${rhubarbExecutable}. Please download it and place it in the bin folder.`);
      return;
    }

    await execCommand({
      command: `${rhubarbExecutable} -f json -o audios/message_${message}.json ${wavFile} -r phonetic`,
    });
    // -r phonetic is faster but less accurate
    console.log(`Lip sync done in ${new Date().getTime() - time}ms`);
  } catch (error) {
    console.error(`Error while getting phonemes for message ${message}:`, error);
  }
};

export { getPhonemes };