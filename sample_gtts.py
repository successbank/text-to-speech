#!/usr/bin/env python3
"""
gTTS 샘플 생성 스크립트
Google Text-to-Speech를 사용한 한국어 음성 합성
"""

import os
import json
from pathlib import Path
from gtts import gTTS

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

def test_gtts(input_file, output_dir):
    """
    gTTS로 다양한 설정의 샘플 생성

    gTTS 파라미터:
    - lang: 언어 코드 (ko=한국어)
    - slow: False(기본속도) 또는 True(느린속도)
    - tld: Top Level Domain (com, co.kr, co.uk 등 - 음성 변형)
    """

    os.makedirs(output_dir, exist_ok=True)

    # 파일 읽기
    with open(input_file, 'r', encoding='utf-8') as f:
        text = f.read()

    clean = clean_text(text)
    sample_text = clean[:500] if len(clean) > 500 else clean

    print("=" * 70)
    print("🎙️  Google TTS (gTTS) 샘플 테스트")
    print("=" * 70)
    print(f"샘플 텍스트 길이: {len(sample_text)} 글자")
    print("=" * 70)

    # 테스트할 설정
    # 형식: (tld, slow, 설명)
    test_configs = [
        # 기본 속도
        ('com', False, 'Google글로벌_기본속도'),
        ('co.kr', False, 'Google한국_기본속도'),
        ('com.au', False, 'Google호주_기본속도'),
        ('co.uk', False, 'Google영국_기본속도'),

        # 느린 속도
        ('com', True, 'Google글로벌_느린속도'),
        ('co.kr', True, 'Google한국_느린속도'),
        ('com.au', True, 'Google호주_느린속도'),
        ('co.uk', True, 'Google영국_느린속도'),
    ]

    print("\n음성 샘플 생성 중...\n")

    configs = []

    for tld, slow, description in test_configs:
        try:
            config = {
                'engine': 'gTTS',
                'lang': 'ko',
                'tld': tld,
                'slow': slow,
                'description': description
            }

            filename = f"gtts_{description}.mp3"
            output_file = os.path.join(output_dir, filename)

            speed_text = "느림" if slow else "기본"
            print(f"  🎤 {description:30} ({speed_text:4}) ", end='')

            # gTTS 생성
            tts = gTTS(text=sample_text, lang='ko', slow=slow, tld=tld)
            tts.save(output_file)

            file_size = os.path.getsize(output_file) / 1024  # KB
            print(f"✅ ({file_size:6.1f} KB)")

            config['filename'] = filename
            config['file_size_kb'] = round(file_size, 1)
            configs.append(config)

        except Exception as e:
            print(f"❌ {e}")

    # 설정값 JSON 저장
    config_file = os.path.join(output_dir, 'gtts_configs.json')
    with open(config_file, 'w', encoding='utf-8') as f:
        json.dump({
            'engine': 'gTTS',
            'language': 'ko',
            'target_file': 'sample.mp3',
            'samples': configs
        }, f, ensure_ascii=False, indent=2)

    print("\n" + "=" * 70)
    print("🎉 모든 gTTS 샘플 생성 완료!")
    print(f"📂 샘플 위치: {output_dir}")
    print(f"⚙️  설정 파일: {config_file}")
    print("\n" + "=" * 70)
    print("📝 생성된 샘플:")
    print("  - Google 글로벌(.com), 한국(.co.kr), 호주(.com.au), 영국(.co.uk)")
    print("  - 각각 기본속도와 느린속도 2가지")
    print("\n💡 gTTS 특징:")
    print("  - 무료, 무제한 사용")
    print("  - API 키 불필요")
    print("  - 안정적이고 자연스러운 한국어")
    print("  - TLD에 따라 약간씩 다른 음성")
    print("\n📝 다음 단계:")
    print("  1. voice_samples_gtts 폴더의 MP3 파일들을 들어보세요")
    print("  2. sample.mp3와 비교해서 가장 유사한 것을 선택하세요")
    print("  3. 선택한 설정을 알려주시면 전체 배치 처리에 적용하겠습니다")
    print("=" * 70)

def main():
    INPUT_FILE = "1/2-3.txt"
    OUTPUT_DIR = "voice_samples_gtts"

    if not os.path.exists(INPUT_FILE):
        print(f"❌ 파일을 찾을 수 없습니다: {INPUT_FILE}")
        return

    test_gtts(INPUT_FILE, OUTPUT_DIR)

if __name__ == "__main__":
    main()
