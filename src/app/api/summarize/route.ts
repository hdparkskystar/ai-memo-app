import { GoogleGenAI } from '@google/genai'
import { NextRequest } from 'next/server'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  if (!process.env.GEMINI_API_KEY) {
    return Response.json(
      {
        error:
          'GEMINI_API_KEY 환경변수가 설정되지 않았습니다. .env.local 파일을 확인해주세요.',
      },
      { status: 500 }
    )
  }

  let content: string
  try {
    const body = await request.json()
    content = body.content
  } catch {
    return Response.json(
      { error: '요청 본문을 파싱할 수 없습니다.' },
      { status: 400 }
    )
  }

  if (!content || typeof content !== 'string' || content.trim().length < 10) {
    return Response.json(
      { error: '요약하기에 내용이 너무 짧습니다.' },
      { status: 400 }
    )
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: `다음 메모 내용을 한국어로 2~4문장으로 간결하게 요약해줘. 요약문만 출력하고 다른 설명은 붙이지 마:\n\n${content.trim()}`,
    })

    const summary = response.text
    if (!summary) {
      return Response.json(
        { error: '요약 결과를 받지 못했습니다. 다시 시도해주세요.' },
        { status: 500 }
      )
    }

    return Response.json({ summary })
  } catch (error) {
    console.error('Gemini API 호출 실패:', error)
    return Response.json(
      { error: 'AI 요약 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' },
      { status: 500 }
    )
  }
}
