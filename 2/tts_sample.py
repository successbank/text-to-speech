#!/usr/bin/env python3
"""
TTS 샘플 스크립트 - 26-27.txt를 음성 파일로 변환
OpenAI TTS API 사용 (alloy 음성, mp3 형식)
"""

import os
import re
from pathlib import Path
from openai import OpenAI

# OpenAI 클라이언트 초기화
client = OpenAI()

# 설정
VOICE = "alloy"
MODEL = "tts-1"  # tts-1-hd for higher quality
OUTPUT_FORMAT = "mp3"

def clean_text_for_tts(text: str) -> str:
    """TTS용 텍스트 정리 - 줄번호 제거 및 특수문자 처리"""
    # 줄번호 패턴 제거 (예: "1→", "12→")
    text = re.sub(r'^\s*\d+→', '', text, flags=re.MULTILINE)
    # 빈 줄 정리
    text = re.sub(r'\n\s*\n', '\n', text)
    # 앞뒤 공백 제거
    text = text.strip()
    return text

def text_to_speech(input_file: str, output_file: str):
    """텍스트 파일을 음성 파일로 변환"""
    # 텍스트 파일 읽기
    with open(input_file, 'r', encoding='utf-8') as f:
        text = f.read()

    # 텍스트 정리
    clean_text = clean_text_for_tts(text)

    print(f"입력 파일: {input_file}")
    print(f"출력 파일: {output_file}")
    print(f"텍스트 길이: {len(clean_text)} 문자")
    print(f"음성: {VOICE}, 모델: {MODEL}")
    print("-" * 50)
    print("변환할 텍스트:")
    print(clean_text)
    print("-" * 50)

    # TTS 생성
    response = client.audio.speech.create(
        model=MODEL,
        voice=VOICE,
        input=clean_text
    )

    # 파일 저장
    response.stream_to_file(output_file)
    print(f"\n음성 파일 생성 완료: {output_file}")

if __name__ == "__main__":
    # 경로 설정
    base_dir = Path(__file__).parent
    input_file = base_dir / "26-27.txt"
    output_dir = base_dir / "audio"
    output_dir.mkdir(exist_ok=True)
    output_file = output_dir / "26-27.mp3"

    # 변환 실행
    text_to_speech(str(input_file), str(output_file))
