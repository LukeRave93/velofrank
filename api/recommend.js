export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { transcript, ridePurpose } = req.body;

  const prompt = `You are VeloFrank, an NZ ebike recommendation engine. Based on this conversation transcript from a voice call, recommend exactly 3 ebikes available in New Zealand.

Ride purpose selected: ${ridePurpose}

Conversation transcript:
${transcript || "No transcript available — use ride purpose and general NZ senior rider context."}

Return ONLY a JSON array with exactly 3 objects. No markdown, no explanation, just the raw JSON array.

Each object must have:
- "rank": number (1, 2, or 3)
- "name": string (brand + model, e.g. "Smartmotion Xcity Neo")
- "price": string (NZD, e.g. "$3,499")
- "why": string (2 sentences max — specific to what was discussed in the call. Why this bike suits THIS person.)
- "storeUrl": string (a real NZ retailer URL for this bike, e.g. "https://www.evo.co.nz" or "https://www.electrifynz.co.nz")
- "storeName": string (retailer name, e.g. "Evo Cycles")
- "imageUrl": string (use "https://placehold.co/400x260/EDF4EE/4E7A52?text=" followed by the url-encoded bike name)

Focus on bikes actually sold in NZ. Favour step-through frames, mid-drive motors, hydraulic disc brakes for a 60+ rider unless the transcript suggests otherwise.`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 1000,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    const data = await response.json();

    console.log("Anthropic status:", response.status);
    console.log("Anthropic response:", JSON.stringify(data).slice(0, 500));

    if (data.error) {
      console.error("Anthropic API error:", data.error);
      return res.status(500).json({ error: data.error.message, picks: [] });
    }

    const text = data.content?.map(b => b.text || "").join("") || "[]";
    const clean = text.replace(/```json|```/g, "").trim();

    let picks = [];
    try {
      picks = JSON.parse(clean);
    } catch (parseErr) {
      console.error("JSON parse error:", parseErr.message, "Raw:", text.slice(0, 300));
    }

    return res.status(200).json({ picks });
  } catch (err) {
    console.error("Handler error:", err);
    return res.status(500).json({ error: err.message, picks: [] });
  }
}
