import { execCommand } from "../utils/files.mjs";
import path from "path";
import fs from "node:fs/promises";

async function convertTextToSpeech({ text, fileName }) {
  // We use PowerShell to generate a WAV file on Windows
  const absolutePath = path.resolve(fileName);
  const scriptPath = path.resolve("tmp_tts.ps1");
  const scriptContent = `
Add-Type -AssemblyName System.speech
$speak = New-Object System.Speech.Synthesis.SpeechSynthesizer
$speak.SetOutputToWaveFile("${absolutePath}")
$speak.Speak("${text.replace(/"/g, '""')}")
$speak.Dispose()
  `;
  
  await fs.writeFile(scriptPath, scriptContent, "utf8");
  await execCommand({ command: `PowerShell -File "${scriptPath}"` });
  await fs.unlink(scriptPath);
}

export { convertTextToSpeech };
