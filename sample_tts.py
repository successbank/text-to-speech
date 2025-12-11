#!/usr/bin/env python3
"""
샘플 TTS 테스트 스크립트
2-3.txt 파일을 여러 음성으로 변환하여 비교할 수 있도록 합니다.
"""

import os
from pathlib import Path
from openai import OpenAI

def clean_text(text):
    """텍스트 전처리: 줄 번호 제거 및 정리"""
    lines = []
    for line in text.split('\n'):
        # 줄 번호와 화살표 제거
        if '→' in line:
            line = line.split('→', 1)[1] if len(line.split('→', 1)) > 1 else line

        # 빈 줄 제거
        line = line.strip()
        if line and line != '---':
            lines.append(line)

    return ' '.join(lines)

def test_voices(api_key, input_file, output_dir):
    """
    여러 음성으로 샘플 생성

    OpenAI TTS 음성 옵션:
    - alloy: 중성적인 톤
    - echo: 남성적인 톤
    - fable: 영국식 발음, 따뜻함
    - onyx: 깊고 안정적인 남성 목소리
    - nova: 여성적이고 친근한 목소리
    - shimmer: 부드럽고 차분한 여성 목소리
    """

    # OpenAI 클라이언트 초기화
    client = OpenAI(api_key=api_key)

    # 출력 디렉토리 생성
    os.makedirs(output_dir, exist_ok=True)

    # 파일 읽기
    with open(input_file, 'r', encoding='utf-8') as f:
        text = f.read()

    # 텍스트 정리
    clean = clean_text(text)

    # 처음 500자만 사용 (샘플용)
    sample_text = clean[:500] if len(clean) > 500 else clean

    print("=" * 60)
    print("🎙️  OpenAI TTS 음성 샘플 테스트")
    print("=" * 60)
    print(f"입력 파일: {input_file}")
    print(f"출력 디렉토리: {output_dir}")
    print(f"샘플 텍스트 길이: {len(sample_text)} 글자")
    print(f"\n샘플 텍스트:\n{sample_text[:200]}...\n")
    print("=" * 60)

    # 테스트할 음성 목록
    voices = {
        'alloy': '중성적, 균형잡힌',
        'echo': '남성적, 깊은 톤',
        'fable': '영국식, 따뜻함',
        'onyx': '남성, 안정적',
        'nova': '여성, 친근함 (권장)',
        'shimmer': '여성, 부드러움'
    }

    print("\n음성 샘플 생성 중...\n")

    for voice_name, description in voices.items():
        try:
            output_file = os.path.join(output_dir, f"sample_{voice_name}.mp3")

            print(f"  🎤 {voice_name:10} ({description:20}) 생성 중...", end=' ')

            response = client.audio.speech.create(
                model="tts-1",
                voice=voice_name,
                input=sample_text
            )

            response.write_to_file(output_file)

            file_size = os.path.getsize(output_file) / 1024  # KB
            print(f"✅ ({file_size:.1f} KB)")

        except Exception as e:
            print(f"❌ 오류: {e}")

    print("\n" + "=" * 60)
    print("🎉 모든 샘플 생성 완료!")
    print(f"📂 샘플 위치: {output_dir}")
    print("\n각 음성 파일을 들어보고 마음에 드는 것을 선택하세요.")
    print("선택 후 batch_tts_openai.py의 VOICE 설정을 변경하면 됩니다.")
    print("=" * 60)

def main():
    # 설정
    INPUT_FILE = "1/2-3.txt"  # 샘플 파일
    OUTPUT_DIR = "voice_samples"  # 샘플 저장 디렉토리
    API_KEY = os.getenv("OPENAI_API_KEY")

    if not API_KEY:
        print("❌ OPENAI_API_KEY 환경 변수가 설정되지 않았습니다.")
        print("   export OPENAI_API_KEY='your-api-key' 를 실행하거나 .env 파일을 생성하세요.")
        return

    if not os.path.exists(INPUT_FILE):
        print(f"❌ 파일을 찾을 수 없습니다: {INPUT_FILE}")
        return

    test_voices(API_KEY, INPUT_FILE, OUTPUT_DIR)

if __name__ == "__main__":
    main()
