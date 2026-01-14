
import { GoogleGenAI, Type } from "@google/genai";
import { Shift, Employee, TradeRequest, SwapConfig } from "../types";

// Always use const ai = new GoogleGenAI({apiKey: process.env.API_KEY});
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeTradeConflict = async (
  initiator: Employee,
  target: Employee,
  initiatorShift: Shift,
  targetShift: Shift,
  allShifts: Shift[],
  config: SwapConfig
) => {
  const prompt = `
    Analyze a shift trade proposal between ${initiator.name} (Initiator) and ${target.name} (Target).
    
    Initiator Shift being offered: ${initiatorShift.date} ${initiatorShift.displayTime} at ${initiatorShift.location}
    Target Shift being requested: ${targetShift.date} ${targetShift.displayTime} at ${targetShift.location}
    
    Target Shift Availability Preference: ${targetShift.availabilityStatus || 'No preference set'}
    (OPEN = Highly likely to accept, BUSY = Will likely reject, NONE = Neutral)

    Department Configuration Rules:
    - Minimum request lead time: ${config.minLeadTimeHours} hours.
    - Holiday trades allowed: ${config.allowHolidaySwaps}
    - Cross-group trades allowed (e.g. Traveler to Staff): ${config.allowCrossGroupSwaps}
    - Non-tradable locations: ${config.nonTradableLocations.join(', ') || 'None'}
    
    Mandatory Fatigue & Labor Rules:
    1. Every employee MUST have a minimum of 2 days off per week (can include HOLIDAY, VAC, SL, or OFF status).
    2. Employees cannot work overlapping shifts.
    3. Employees cannot work more than 6 consecutive days without a day off.

    Context:
    Initiator status: ${initiatorShift.status || 'Normal'}
    Target status: ${targetShift.status || 'Normal'}

    Analysis Requirements:
    - Check if the swap results in either employee working 7 consecutive days.
    - Check if either employee would end up with fewer than 2 non-working days in the week of ${initiatorShift.date} or ${targetShift.date}.
    - Check if the swap violates any Department Configuration Rules.
    - Mention the employee's availability preference.
    
    Provide professional reasoning for approval or rejection. 
    Format: JSON with fields 'status' (SAFE, WARNING, BLOCKED) and 'reasoning'.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            status: { type: Type.STRING, description: 'One of SAFE, WARNING, BLOCKED' },
            reasoning: { type: Type.STRING, description: 'Detailed explanation of why the trade is okay or not.' },
          },
          required: ['status', 'reasoning']
        }
      },
    });

    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    return { status: 'WARNING', reasoning: 'Automated analysis unavailable. Manual review required.' };
  }
};
