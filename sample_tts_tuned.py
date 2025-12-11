#!/usr/bin/env python3
"""
샘플 TTS 튜닝 스크립트
다양한 모델, 음성, 속도 조합으로 샘플 생성
"""

import os
from pathlib import Path
from openai import OpenAI

def clean_text(text):
    """텍스트 전처리: 줄 번호 제거 및 정리"""
    lines = []
    for line in text.split('\n'):
        if '→' in line:
            line = line.split('→', 1)[1] if len(line.split('→', 1)) > 1 else line
        line = line.strip()
        if line and line != '---':
            lines.append(line)
    return ' '.join(lines)

def test_tuned_voices(api_key, input_file, output_dir):
    """
    다양한 설정으로 샘플 생성

    OpenAI TTS 파라미터:
    - model: tts-1 (빠름) 또는 tts-1-hd (고품질)
    - voice: alloy, echo, fable, onyx, nova, shimmer
    - speed: 0.25 ~ 4.0 (기본값: 1.0)
    """

    client = OpenAI(api_key=api_key)
    os.makedirs(output_dir, exist_ok=True)

    # 파일 읽기
    with open(input_file, 'r', encoding='utf-8') as f:
        text = f.read()

    clean = clean_text(text)
    sample_text = clean[:500] if len(clean) > 500 else clean

    print("=" * 60)
    print("🎙️  OpenAI TTS 튜닝된 음성 샘플 테스트")
    print("=" * 60)
    print(f"샘플 텍스트 길이: {len(sample_text)} 글자")
    print("=" * 60)

    # 테스트할 조합
    # 형식: (음성, 모델, 속도, 설명)
    test_configs = [
        # HD 모델, 다양한 음성, 기본 속도
        ('nova', 'tts-1-hd', 1.0, 'HD_여성_친근_기본속도'),
        ('shimmer', 'tts-1-hd', 1.0, 'HD_여성_부드러움_기본속도'),
        ('alloy', 'tts-1-hd', 1.0, 'HD_중성_기본속도'),
        ('onyx', 'tts-1-hd', 1.0, 'HD_남성_안정_기본속도'),

        # 속도 조절 (nova 음성)
        ('nova', 'tts-1-hd', 0.85, 'HD_여성_친근_느린속도'),
        ('nova', 'tts-1-hd', 0.9, 'HD_여성_친근_약간느린속도'),
        ('nova', 'tts-1-hd', 1.1, 'HD_여성_친근_약간빠른속도'),

        # 속도 조절 (shimmer 음성)
        ('shimmer', 'tts-1-hd', 0.85, 'HD_여성_부드러움_느린속도'),
        ('shimmer', 'tts-1-hd', 0.9, 'HD_여성_부드러움_약간느린속도'),

        # 일반 모델 비교
        ('nova', 'tts-1', 1.0, '일반_여성_친근_기본속도'),
        ('shimmer', 'tts-1', 1.0, '일반_여성_부드러움_기본속도'),
    ]

    print("\n음성 샘플 생성 중...\n")

    for voice, model, speed, description in test_configs:
        try:
            output_file = os.path.join(output_dir, f"tuned_{description}.mp3")

            print(f"  🎤 {description:40} ", end='')

            response = client.audio.speech.create(
                model=model,
                voice=voice,
                speed=speed,
                input=sample_text
            )

            response.write_to_file(output_file)

            file_size = os.path.getsize(output_file) / 1024  # KB
            print(f"✅ ({file_size:.1f} KB)")

        except Exception as e:
            print(f"❌ {e}")

    print("\n" + "=" * 60)
    print("🎉 모든 튜닝 샘플 생성 완료!")
    print(f"📂 샘플 위치: {output_dir}")
    print("\n각 음성 파일을 들어보고 sample.mp3와 가장 유사한 것을 선택하세요.")
    print("\n💡 권장:")
    print("  - HD 모델이 고품질")
    print("  - nova/shimmer가 여성 목소리")
    print("  - 속도 0.85~0.9가 안정적이고 명확함")
    print("=" * 60)

def main():
    INPUT_FILE = "1/2-3.txt"
    OUTPUT_DIR = "voice_samples_tuned"
    API_KEY = os.getenv("OPENAI_API_KEY")

    if not API_KEY:
        print("❌ OPENAI_API_KEY 환경 변수가 설정되지 않았습니다.")
        print("   export OPENAI_API_KEY='your-api-key' 를 실행하거나 .env 파일을 생성하세요.")
        return

    if not os.path.exists(INPUT_FILE):
        print(f"❌ 파일을 찾을 수 없습니다: {INPUT_FILE}")
        return

    test_tuned_voices(API_KEY, INPUT_FILE, OUTPUT_DIR)

if __name__ == "__main__":
    main()
