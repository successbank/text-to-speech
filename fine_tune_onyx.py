#!/usr/bin/env python3
"""
Onyx 음성 세부 튜닝 스크립트
sample.mp3와 유사하게 만들기 위한 다양한 속도 테스트
"""

import os
import json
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

def fine_tune_onyx(api_key, input_file, output_dir):
    """
    Onyx 음성으로 다양한 속도 테스트
    """

    client = OpenAI(api_key=api_key)
    os.makedirs(output_dir, exist_ok=True)

    # 파일 읽기
    with open(input_file, 'r', encoding='utf-8') as f:
        text = f.read()

    clean = clean_text(text)
    sample_text = clean[:500] if len(clean) > 500 else clean

    print("=" * 70)
    print("🎙️  Onyx 음성 세부 튜닝 테스트")
    print("=" * 70)
    print(f"목표: sample.mp3와 최대한 유사하게 만들기")
    print(f"기본 음성: onyx (남성, 안정적)")
    print(f"샘플 텍스트 길이: {len(sample_text)} 글자")
    print("=" * 70)

    # 테스트할 속도 범위 (세밀하게)
    # 형식: (속도, 설명)
    speed_tests = [
        # 느린 속도 범위
        (0.75, '매우_느림'),
        (0.80, '상당히_느림'),
        (0.85, '느림'),
        (0.88, '약간_느림_1'),
        (0.90, '약간_느림_2'),
        (0.92, '약간_느림_3'),
        (0.95, '거의_기본'),

        # 기본 속도
        (1.0, '기본속도'),

        # 빠른 속도 범위
        (1.05, '약간_빠름_1'),
        (1.08, '약간_빠름_2'),
        (1.10, '약간_빠름_3'),
        (1.12, '약간_빠름_4'),
        (1.15, '빠름'),
        (1.20, '상당히_빠름'),
        (1.25, '매우_빠름'),
    ]

    print("\n음성 샘플 생성 중...\n")

    # 설정값 저장용
    configs = []

    for speed, description in speed_tests:
        try:
            config = {
                'voice': 'onyx',
                'model': 'tts-1-hd',
                'speed': speed,
                'description': description
            }

            filename = f"onyx_speed_{speed:.2f}_{description}.mp3"
            output_file = os.path.join(output_dir, filename)

            print(f"  🎤 속도 {speed:.2f} ({description:20}) ", end='')

            response = client.audio.speech.create(
                model='tts-1-hd',
                voice='onyx',
                speed=speed,
                input=sample_text
            )

            response.write_to_file(output_file)

            file_size = os.path.getsize(output_file) / 1024  # KB
            print(f"✅ ({file_size:6.1f} KB)")

            # 설정에 파일 정보 추가
            config['filename'] = filename
            config['file_size_kb'] = round(file_size, 1)
            configs.append(config)

        except Exception as e:
            print(f"❌ {e}")

    # 설정값을 JSON 파일로 저장
    config_file = os.path.join(output_dir, 'tuning_configs.json')
    with open(config_file, 'w', encoding='utf-8') as f:
        json.dump({
            'base_voice': 'onyx',
            'base_model': 'tts-1-hd',
            'target_file': 'sample.mp3',
            'samples': configs
        }, f, ensure_ascii=False, indent=2)

    print("\n" + "=" * 70)
    print("🎉 모든 세부 튜닝 샘플 생성 완료!")
    print(f"📂 샘플 위치: {output_dir}")
    print(f"⚙️  설정 파일: {config_file}")
    print("\n" + "=" * 70)
    print("📝 다음 단계:")
    print("  1. voice_samples_onyx 폴더의 각 MP3 파일을 들어보세요")
    print("  2. sample.mp3와 가장 유사한 파일을 찾으세요")
    print("  3. 파일명에서 속도 값을 확인하세요 (예: onyx_speed_0.90_약간_느림_2.mp3)")
    print("  4. 선택한 속도를 알려주시면 전체 배치 처리에 적용하겠습니다")
    print("\n💡 권장 비교 방법:")
    print("  - sample.mp3를 먼저 들으세요")
    print("  - 생성된 샘플들을 순서대로 들으면서 비교하세요")
    print("  - 발음 속도, 톤, 느낌이 가장 비슷한 것을 선택하세요")
    print("=" * 70)

def main():
    INPUT_FILE = "1/2-3.txt"
    OUTPUT_DIR = "voice_samples_onyx"
    API_KEY = os.getenv("OPENAI_API_KEY")

    if not API_KEY:
        print("❌ OPENAI_API_KEY 환경 변수가 설정되지 않았습니다.")
        print("   export OPENAI_API_KEY='your-api-key' 를 실행하거나 .env 파일을 생성하세요.")
        return

    if not os.path.exists(INPUT_FILE):
        print(f"❌ 파일을 찾을 수 없습니다: {INPUT_FILE}")
        return

    fine_tune_onyx(API_KEY, INPUT_FILE, OUTPUT_DIR)

if __name__ == "__main__":
    main()
