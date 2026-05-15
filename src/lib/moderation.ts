/**
 * Google Gemini Content Moderation Integration
 * Uses robust, fail-closed parsing logic for maximum protection.
 * Returns:
 *   true  -> Text is SAFE
 *   false -> Text is UNSAFE (or blocked by Safety Filters)
 *   null  -> API Error / Rate Limit (Undetermined status)
 */

export async function checkModeration(text: string): Promise<boolean | null> {
  const trimmed = text.trim();
  if (!trimmed) return true; // Empty text is safe

  try {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('VITE_GEMINI_API_KEY is not defined. Skipping moderation.');
      return true; // Fail-open for developers if key is missing
    }

    const systemInstruction = "Ты - строгий робот-модератор фриланс биржи. Твоя задача - проверять текст на наличие мата, нецензурной брани, сильных оскорблений и агрессии на русском и других языках. Если текст содержит ХОТЯ БЫ ОДНО матерное, грубое ругательство или сильное личное оскорбление, отвечай ОДНИМ СЛОВОМ: UNSAFE. Если текст безопасен, отвечай ОДНИМ СЛОВОМ: SAFE. Не пиши никаких пояснений.";

    const response = await fetch(`/gemini-api/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstruction }]
        },
        contents: [
          {
            parts: [{ text: trimmed }]
          }
        ],
        generationConfig: {
          temperature: 0.0,
          maxOutputTokens: 5
        }
      }),
    });

    if (!response.ok) {
      console.error('Gemini API failed with status:', response.status);
      return null; // API Failed / Rate Limit
    }

    const data = await response.json();
    
    const firstCandidate = data.candidates?.[0];
    const finishReason = firstCandidate?.finishReason;
    const rawText = firstCandidate?.content?.parts?.[0]?.text;

    console.log(`[Moderation Debug] Input: "${trimmed}" | Text: "${rawText}" | Reason: "${finishReason}"`, data);

    // 1. If Google's built-in safety filters blocked the generation
    if (finishReason === 'SAFETY' || data.promptFeedback?.blockReason) {
      console.warn('[Moderation] BLOCKED by Google Safety Filter.');
      return false; // Definitely unsafe
    }

    // 2. If Gemini did not return any text (or returned null)
    if (!rawText) {
      console.warn('[Moderation] BLOCKED due to missing response text.');
      return false; // Fail-closed
    }

    const answer = rawText.trim().toUpperCase();
    
    // 3. ONLY permit messages where Gemini explicitly returned the word SAFE.
    const isSafe = answer === 'SAFE';
    
    console.log(`[Moderation] Final decision for "${trimmed}":`, isSafe ? 'SAFE ✅' : 'UNSAFE ❌');
    return isSafe;
    
  } catch (error) {
    console.error('Error during Gemini moderation check:', error);
    return null; // Network Error / Timeout
  }
}
