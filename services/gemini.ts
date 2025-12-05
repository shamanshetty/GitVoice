import { OpenRouter } from "@openrouter/sdk";

const apiKey = process.env.OPENROUTER_API_KEY;
const openrouter = new OpenRouter({
  apiKey: apiKey,
});

// --- Main Service Functions ---

/**
 * Step 1: Analyze the code and generate a natural language script suitable for TTS.
 */
export const generateExplanationScript = async (code: string, fileName: string): Promise<string> => {
  if (!apiKey) {
    throw new Error("Missing OPENROUTER_API_KEY");
  }

  try {
    const prompt = `
      You are GitVoice, a senior software engineer explaining code to a junior developer.
      Analyze the following code file (${fileName}).
      
      Your goal is to explain the *logic* and *intent*, not just read the syntax.
      Do not say "open bracket" or "semicolon".
      Explain what the functions do, how data flows, and why certain architectural decisions might have been made.
      
      Keep the explanation concise but engaging. It should take about 1-2 minutes to read aloud.
      Format the output as a plain text script ready to be spoken.
      
      Code:
      \`\`\`
      ${code.substring(0, 20000)} 
      \`\`\`
      (Note: Code truncated if too long)
    `;

    const completion = await openrouter.chat.send({
      model: "tngtech/tng-r1t-chimera:free",
      messages: [
        {
          role: "user",
          content: prompt
        }
      ]
    });

    return completion.choices[0]?.message?.content || "I couldn't generate an explanation for this code.";
  } catch (error) {
    console.error("Error generating explanation:", error);
    throw error;
  }
};

/**
 * Interactive Chat: Ask questions about the code.
 */
export const askQuestionAboutCode = async (
  question: string,
  code: string,
  history: { role: 'user' | 'model'; text: string }[]
): Promise<string> => {
  if (!apiKey) {
    throw new Error("Missing OPENROUTER_API_KEY");
  }

  try {
    const systemInstruction = `
      You are an expert code tutor. You have the context of a specific code file.
      Answer the user's questions about the code specifically.
      Be helpful, concise, and encourage best practices.
      Keep answers short (under 3 sentences) so they are easy to listen to.
      Do not use markdown formatting like bolding or code blocks, as the output will be read by a text-to-speech engine.
    `;

    const messages = [
      {
        role: "system",
        content: systemInstruction
      },
      {
        role: "user",
        content: `Here is the code file context:\n\`\`\`\n${code.substring(0, 30000)}\n\`\`\``
      },
      {
        role: "assistant",
        content: "Understood. I have analyzed the code. What questions do you have?"
      },
      ...history.map(h => ({
        role: h.role === 'model' ? 'assistant' : h.role, // OpenRouter uses 'assistant'
        content: h.text
      })),
      {
        role: "user",
        content: question
      }
    ];

    // @ts-ignore - OpenRouter SDK types might be strict about roles
    const completion = await openrouter.chat.send({
      model: "tngtech/tng-r1t-chimera:free",
      messages: messages
    });

    return completion.choices[0]?.message?.content || "I'm not sure how to answer that.";

  } catch (error) {
    console.error("Chat error:", error);
    return "Sorry, I encountered an error while processing your question.";
  }
};