#!/usr/bin/env python3
"""
배치 TTS 더빙 스크립트 (Fish Speech 사용)
여러 txt 파일을 한 번에 음성 파일로 변환합니다.
"""

import os
import glob
from pathlib import Path
from transformers import pipeline
import soundfile as sf
import numpy as np

def clean_text(text):
    """텍스트 전처리: 줄 번호 제거 및 정리"""
    lines = []
    for line in text.split('\n'):
        # 줄 번호와 화살표 제거 (예: "1→")
        if '→' in line:
            line = line.split('→', 1)[1] if len(line.split('→', 1)) > 1 else line

        # 빈 줄과 공백만 있는 줄 제거
        line = line.strip()
        if line and line != '---':
            lines.append(line)

    return ' '.join(lines)

def batch_tts(input_dir, output_dir, model_name="fishaudio/fish-speech-1.4"):
    """
    지정된 디렉토리의 모든 txt 파일을 음성으로 변환

    Args:
        input_dir: txt 파일이 있는 디렉토리
        output_dir: 음성 파일을 저장할 디렉토리
        model_name: 사용할 TTS 모델
    """

    # 출력 디렉토리 생성
    os.makedirs(output_dir, exist_ok=True)

    print(f"Fish Speech TTS 모델 로딩 중: {model_name}")
    print("이 작업은 처음에 시간이 걸릴 수 있습니다...")

    try:
        # TTS 파이프라인 초기화
        tts = pipeline("text-to-speech", model=model_name)
        print("모델 로딩 완료!\n")
    except Exception as e:
        print(f"모델 로딩 실패: {e}")
        print("\n대안: edge-tts를 사용하시겠습니까?")
        print("명령어: pip install edge-tts")
        return

    # txt 파일 찾기
    txt_files = glob.glob(os.path.join(input_dir, "**/*.txt"), recursive=True)

    if not txt_files:
        print(f"'{input_dir}'에서 txt 파일을 찾을 수 없습니다.")
        return

    print(f"총 {len(txt_files)}개의 파일을 처리합니다.\n")

    # 각 파일 처리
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
            output_file = os.path.join(output_dir, f"{base_name}.wav")

            print(f"[{idx}/{len(txt_files)}] 🎤 처리 중: {Path(txt_file).name}")
            print(f"   텍스트: {clean[:100]}{'...' if len(clean) > 100 else ''}")

            # TTS 변환
            speech = tts(clean)

            # 음성 데이터 저장
            audio = speech["audio"]
            sampling_rate = speech["sampling_rate"]

            # numpy 배열로 변환 (필요한 경우)
            if not isinstance(audio, np.ndarray):
                audio = np.array(audio)

            # 파일 저장
            sf.write(output_file, audio, sampling_rate)

            print(f"   ✅ 저장 완료: {output_file}\n")

        except Exception as e:
            print(f"[{idx}/{len(txt_files)}] ❌ 오류 발생: {Path(txt_file).name}")
            print(f"   오류 내용: {e}\n")
            continue

    print("=" * 60)
    print("🎉 모든 파일 처리가 완료되었습니다!")
    print(f"📂 출력 디렉토리: {output_dir}")

if __name__ == "__main__":
    # 설정
    INPUT_DIR = "1"  # txt 파일이 있는 디렉토리
    OUTPUT_DIR = "output_audio"  # 음성 파일을 저장할 디렉토리

    print("=" * 60)
    print("🎙️  배치 TTS 더빙 스크립트 (Fish Speech)")
    print("=" * 60)
    print(f"입력 디렉토리: {INPUT_DIR}")
    print(f"출력 디렉토리: {OUTPUT_DIR}")
    print("=" * 60)
    print()

    batch_tts(INPUT_DIR, OUTPUT_DIR)
