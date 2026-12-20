import { NextRequest, NextResponse } from 'next/server';
import { executeGeminiWithFailover, getGeminiApiKeys } from '@/lib/gemini';

export async function POST(req: NextRequest) {
  try {
    const keys = getGeminiApiKeys();
    if (keys.length === 0) {
      return NextResponse.json(
        { error: 'No Gemini API keys found. Please set GEMINI_API_KEYS in .env.local' },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { systemPrompt, history, userMessage } = body;

    if (!userMessage && (!history || history.length === 0)) {
      return NextResponse.json({ error: 'Message or history is required' }, { status: 400 });
    }

    // Format conversation history into prompt
    let conversationText = '';
    if (Array.isArray(history)) {
      conversationText = history
        .slice(-10) // keep last 10 turns for context
        .map((h: { role: string; content: string }) => `${h.role === 'ai' ? 'INTERVIEWER' : 'CANDIDATE'}: ${h.content}`)
        .join('\n\n');
    }

    const prompt = `
${conversationText ? `PAST CONVERSATION:\n${conversationText}\n\n` : ''}
CANDIDATE'S LATEST RESPONSE:
${userMessage || '(Candidate has just joined the call and is waiting for your greeting)'}

INTERVIEWER'S INSTRUCTIONS:
- Respond in character as the professional interviewer.
- Keep your response brief and spoken-word friendly (1 to 3 short spoken sentences).
- Give a brief acknowledgment of the candidate's answer, then ask your next interview question.
- Do NOT provide evaluation scores or meta-commentary right now.
- Total response should feel natural when spoken aloud.`;

    const aiResponse = await executeGeminiWithFailover({
      prompt,
      systemInstruction: systemPrompt || 'You are an expert technical and behavioral job interviewer. Keep questions concise and realistic.',
      temperature: 0.7,
    });

    return NextResponse.json({ message: aiResponse.trim() });
  } catch (err: any) {
    console.error('Gemini chat turn error:', err);
    return NextResponse.json({ error: err.message || 'Chat turn failed' }, { status: 500 });
  }
}
