#!/usr/bin/env python3
"""
gTTS 속도 조절 샘플 생성 스크립트
Google한국 기본속도를 기반으로 다양한 속도 샘플 생성
"""

import os
import json
from pathlib import Path
from gtts import gTTS
from pydub import AudioSegment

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

def change_speed(audio_file, speed_factor, output_file):
    """
    오디오 파일의 재생 속도 변경

    Args:
        audio_file: 입력 오디오 파일
        speed_factor: 속도 배율 (1.0=원본, 1.1=10%빠르게, 0.9=10%느리게)
        output_file: 출력 파일 경로
    """
    # 오디오 로드
    sound = AudioSegment.from_mp3(audio_file)

    # frame_rate를 조정하여 속도 변경
    # frame_rate를 높이면 빨라지고, 낮추면 느려짐
    new_frame_rate = int(sound.frame_rate * speed_factor)

    # frame_rate 변경
    sound_with_altered_frame_rate = sound._spawn(sound.raw_data, overrides={
        "frame_rate": new_frame_rate
    })

    # 원래 frame_rate로 되돌려서 재생 속도만 변경
    sound_changed = sound_with_altered_frame_rate.set_frame_rate(sound.frame_rate)

    # 파일 저장
    sound_changed.export(output_file, format="mp3")

def test_gtts_speeds(input_file, output_dir):
    """
    gTTS로 음성 생성 후 다양한 속도로 변환
    """

    os.makedirs(output_dir, exist_ok=True)

    # 파일 읽기
    with open(input_file, 'r', encoding='utf-8') as f:
        text = f.read()

    clean = clean_text(text)
    sample_text = clean[:500] if len(clean) > 500 else clean

    print("=" * 70)
    print("🎙️  gTTS 속도 조절 샘플 테스트")
    print("=" * 70)
    print(f"기본 음성: Google 한국(.co.kr)")
    print(f"샘플 텍스트 길이: {len(sample_text)} 글자")
    print("=" * 70)

    # 먼저 기본 음성 생성
    print("\n1️⃣  기본 음성 생성 중...")
    temp_file = os.path.join(output_dir, "temp_original.mp3")

    tts = gTTS(text=sample_text, lang='ko', slow=False, tld='co.kr')
    tts.save(temp_file)
    print(f"   ✅ 기본 음성 생성 완료\n")

    # 테스트할 속도 배율
    speed_tests = [
        (0.85, '15%_느리게'),
        (0.90, '10%_느리게'),
        (0.95, '5%_느리게'),
        (1.00, '원본속도'),
        (1.05, '5%_빠르게'),
        (1.10, '10%_빠르게'),  # 사용자 요청
        (1.15, '15%_빠르게'),
        (1.20, '20%_빠르게'),
    ]

    print("2️⃣  속도 조절된 샘플 생성 중...\n")

    configs = []

    for speed_factor, description in speed_tests:
        try:
            config = {
                'engine': 'gTTS',
                'lang': 'ko',
                'tld': 'co.kr',
                'slow': False,
                'speed_factor': speed_factor,
                'description': description
            }

            filename = f"gtts_Korea_speed_{speed_factor:.2f}_{description}.mp3"
            output_file = os.path.join(output_dir, filename)

            print(f"  🎤 속도 {speed_factor:.2f}x ({description:15}) ", end='')

            # 속도 변경
            change_speed(temp_file, speed_factor, output_file)

            file_size = os.path.getsize(output_file) / 1024  # KB
            print(f"✅ ({file_size:6.1f} KB)")

            config['filename'] = filename
            config['file_size_kb'] = round(file_size, 1)
            configs.append(config)

        except Exception as e:
            print(f"❌ {e}")

    # 임시 파일 삭제
    if os.path.exists(temp_file):
        os.remove(temp_file)

    # 설정값 JSON 저장
    config_file = os.path.join(output_dir, 'gtts_speed_configs.json')
    with open(config_file, 'w', encoding='utf-8') as f:
        json.dump({
            'engine': 'gTTS',
            'base_voice': 'Google Korea (.co.kr)',
            'target_file': 'sample.mp3',
            'samples': configs
        }, f, ensure_ascii=False, indent=2)

    print("\n" + "=" * 70)
    print("🎉 모든 속도 조절 샘플 생성 완료!")
    print(f"📂 샘플 위치: {output_dir}")
    print(f"⚙️  설정 파일: {config_file}")
    print("\n" + "=" * 70)
    print("📝 생성된 샘플:")
    print("  - 속도: 0.85x ~ 1.20x (85% ~ 120%)")
    print("  - 기본 음성: Google 한국")
    print("  - 총 8가지 속도 샘플")
    print("\n💡 추천:")
    print("  - 1.10x (10% 빠르게) - 사용자 요청 속도")
    print("  - sample.mp3와 비교해서 최적 속도 선택")
    print("\n📝 다음 단계:")
    print("  1. voice_samples_gtts_speed 폴더의 MP3 파일들을 들어보세요")
    print("  2. sample.mp3와 비교해서 가장 유사한 속도를 선택하세요")
    print("  3. 선택한 속도를 알려주시면 전체 배치 처리에 적용하겠습니다")
    print("=" * 70)

def main():
    INPUT_FILE = "1/2-3.txt"
    OUTPUT_DIR = "voice_samples_gtts_speed"

    if not os.path.exists(INPUT_FILE):
        print(f"❌ 파일을 찾을 수 없습니다: {INPUT_FILE}")
        return

    test_gtts_speeds(INPUT_FILE, OUTPUT_DIR)

if __name__ == "__main__":
    main()
