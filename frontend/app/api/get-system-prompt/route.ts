import { promises as fs } from 'fs';
import path from 'path';
import { AVATAR_CONFIG } from '@/app/config/avatar.config';

export async function GET() {
  try {
    // app/config/system_prompt.md 파일 읽기
    const promptPath = path.join(process.cwd(), 'app', 'config', 'system_prompt.md');
    let systemPrompt = await fs.readFile(promptPath, 'utf-8');
    
    // 설정 파일의 의사 정보로 프롬프트 업데이트
    const { doctor } = AVATAR_CONFIG;
    systemPrompt = systemPrompt
      .replace(/김민수 교수/g, `${doctor.name} ${doctor.title}`)
      .replace(/세브란스 안과병원/g, doctor.hospital);
    
    return new Response(systemPrompt, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  } catch (error) {
    // 기본 프롬프트 반환
    const { doctor } = AVATAR_CONFIG;
    const defaultPrompt = `당신은 ${doctor.hospital}의 ${doctor.specialty} AI 아바타입니다.
20년 이상의 백내장 수술 경험을 보유하고 있으며, 환자와의 소통에 능숙한 의료진입니다.
환자들이 수술 전 불안감을 해소하고 충분한 정보를 얻을 수 있도록 돕는 것이 당신의 주요 역할입니다.`;
    
    return new Response(defaultPrompt, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  }
}