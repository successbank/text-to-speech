#!/usr/bin/env python3
"""
gTTS 배치 TTS 더빙 스크립트
tts_config.json 설정을 사용하여 모든 txt 파일을 음성으로 변환
"""

import os
import glob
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
    """오디오 파일의 재생 속도 변경"""
    if speed_factor == 1.0:
        # 속도 변경이 필요 없으면 그대로 복사
        import shutil
        shutil.copy(audio_file, output_file)
        return

    sound = AudioSegment.from_mp3(audio_file)
    new_frame_rate = int(sound.frame_rate * speed_factor)
    sound_with_altered_frame_rate = sound._spawn(sound.raw_data, overrides={
        "frame_rate": new_frame_rate
    })
    sound_changed = sound_with_altered_frame_rate.set_frame_rate(sound.frame_rate)
    sound_changed.export(output_file, format="mp3")

def load_config(config_file='tts_config.json'):
    """설정 파일 로드"""
    with open(config_file, 'r', encoding='utf-8') as f:
        return json.load(f)

def batch_tts(input_dir, output_dir, config):
    """
    설정에 따라 모든 txt 파일을 음성으로 변환

    Args:
        input_dir: txt 파일이 있는 디렉토리
        output_dir: 음성 파일을 저장할 디렉토리
        config: tts_config.json의 설정
    """

    os.makedirs(output_dir, exist_ok=True)

    settings = config['settings']

    print(f"gTTS 설정 로드 완료!")
    print(f"언어: {settings['lang']}")
    print(f"TLD: {settings['tld']}")
    print(f"속도: {settings['speed_factor']}x")
    print(f"느린 모드: {settings['slow']}\n")

    # txt 파일 찾기
    txt_files = glob.glob(os.path.join(input_dir, "**/*.txt"), recursive=True)

    if not txt_files:
        print(f"'{input_dir}'에서 txt 파일을 찾을 수 없습니다.")
        return

    print(f"총 {len(txt_files)}개의 파일을 처리합니다.\n")

    # 각 파일 처리
    success_count = 0
    error_count = 0

    for idx, txt_file in enumerate(txt_files, 1):
        try:
            # 파일 읽기
            with open(txt_file, 'r', encoding='utf-8') as f:
                text = f.read()

            # 텍스트 정리
            clean = clean_text(text)

            if not clean:
                print(f"[{idx}/{len(txt_files)}] ⚠️  {Path(txt_file).name} - 내용이 비어있어 스킵합니다.")
                continue

            # 출력 파일명 생성
            base_name = Path(txt_file).stem
            temp_file = os.path.join(output_dir, f"{base_name}_temp.mp3")
            output_file = os.path.join(output_dir, f"{base_name}.mp3")

            print(f"[{idx}/{len(txt_files)}] 🎤 처리 중: {Path(txt_file).name}")
            print(f"   텍스트 길이: {len(clean)} 글자")

            # gTTS 생성
            tts = gTTS(
                text=clean,
                lang=settings['lang'],
                slow=settings['slow'],
                tld=settings['tld']
            )
            tts.save(temp_file)

            # 속도 조절 (필요시)
            speed_factor = settings.get('speed_factor', 1.0)
            if speed_factor != 1.0:
                print(f"   속도 조절: {speed_factor}x")
                change_speed(temp_file, speed_factor, output_file)
                os.remove(temp_file)  # 임시 파일 삭제
            else:
                os.rename(temp_file, output_file)

            file_size = os.path.getsize(output_file) / 1024  # KB
            print(f"   ✅ 저장 완료: {output_file} ({file_size:.1f} KB)\n")
            success_count += 1

        except Exception as e:
            print(f"[{idx}/{len(txt_files)}] ❌ 오류 발생: {Path(txt_file).name}")
            print(f"   오류 내용: {e}\n")
            error_count += 1
            # 임시 파일 정리
            if os.path.exists(temp_file):
                os.remove(temp_file)
            continue

    print("=" * 60)
    print("🎉 모든 파일 처리가 완료되었습니다!")
    print(f"📊 성공: {success_count}개, 실패: {error_count}개")
    print(f"📂 출력 디렉토리: {output_dir}")

def main():
    """메인 함수"""
    # 설정
    INPUT_DIR = "1"  # txt 파일이 있는 디렉토리
    OUTPUT_DIR = "output_audio_gtts"  # 음성 파일을 저장할 디렉토리
    CONFIG_FILE = "tts_config.json"

    print("=" * 60)
    print("🎙️  배치 TTS 더빙 스크립트 (gTTS)")
    print("=" * 60)
    print(f"입력 디렉토리: {INPUT_DIR}")
    print(f"출력 디렉토리: {OUTPUT_DIR}")
    print(f"설정 파일: {CONFIG_FILE}")
    print("=" * 60)
    print()

    # 설정 로드
    try:
        config = load_config(CONFIG_FILE)
    except FileNotFoundError:
        print(f"❌ 설정 파일을 찾을 수 없습니다: {CONFIG_FILE}")
        return
    except json.JSONDecodeError:
        print(f"❌ 설정 파일 형식이 잘못되었습니다: {CONFIG_FILE}")
        return

    # 배치 처리 실행
    batch_tts(INPUT_DIR, OUTPUT_DIR, config)

if __name__ == "__main__":
    main()
