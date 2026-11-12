// ai/modelRouter.js — Routes LLM requests to configured provider
// All AI SDK requires are LAZY (inside call()) to prevent blocking
// module initialization and corrupting sibling modules in require cache.
"use strict";

const { getDefaultAiModelInternal } = require("../controllers/aiModelController");

const isGemini    = (id = "") => id.toLowerCase().includes("gemini");
const isGroq      = (id = "") => ["llama","mixtral","gemma"].some(k => id.toLowerCase().includes(k));
const isAnthropic = (id = "") => id.toLowerCase().includes("claude");

const call = async (systemPrompt, userMessage, modelOverride = null) => {
  const model = modelOverride || await getDefaultAiModelInternal();
  if (!model) throw Object.assign(new Error("No AI model configured"), { errorCode: "NO_MODEL" });

  const { api_key, model_id } = model;
  const start = Date.now();
  let text;

  if (isGemini(model_id)) {
    const { GoogleGenAI } = require("@google/genai");
    const ai       = new GoogleGenAI({ apiKey: api_key });
    const response = await ai.models.generateContent({
      model: model_id || "gemini-2.0-flash",
      contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\n${userMessage}` }] }],
      config: { responseMimeType: "application/json" },
    });
    text = response.text;

  } else if (isGroq(model_id)) {
    const Groq     = require("groq-sdk");
    const groq     = new Groq({ apiKey: api_key });
    const response = await groq.chat.completions.create({
      model: model_id,
      messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userMessage }],
      response_format: { type: "json_object" },
    });
    text = response.choices[0]?.message?.content || "{}";

  } else if (isAnthropic(model_id)) {
    const Anthropic = require("@anthropic-ai/sdk");
    const anthropic = new Anthropic({ apiKey: api_key });
    const response  = await anthropic.messages.create({
      model: model_id, max_tokens: 4096,
      system: systemPrompt,
      messages: [{ role: "user", content: userMessage + "\n\nReturn ONLY valid JSON." }],
    });
    text = response.content.find(c => c.type === "text")?.text || "{}";

  } else {
    const OpenAI   = require("openai");
    const client   = new OpenAI({ apiKey: api_key });
    const response = await client.chat.completions.create({
      model: model_id,
      messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userMessage }],
      response_format: { type: "json_object" },
    });
    text = response.choices[0]?.message?.content || "{}";
  }

  return { text, model_id, latency: Date.now() - start };
};

module.exports = { call };
