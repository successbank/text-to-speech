#!/usr/bin/env python3
"""
배치 TTS 더빙 스크립트 (OpenAI TTS 사용)
여러 txt 파일을 한 번에 음성 파일로 변환합니다.
OpenAI TTS를 사용하여 고품질 한국어 음성을 생성합니다.
"""

import os
import glob
from pathlib import Path
from openai import OpenAI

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

def split_text(text, max_length=4000):
    """
    텍스트를 작은 청크로 분할 (OpenAI TTS 길이 제한: 4096 characters)

    Args:
        text: 분할할 텍스트
        max_length: 최대 문자 길이 (기본값: 4000, 여유 있게 설정)

    Returns:
        분할된 텍스트 리스트
    """
    if len(text) <= max_length:
        return [text]

    # 문장 단위로 분할
    sentences = []
    for sep in ['. ', '? ', '! ', ', ', ' ']:
        if sentences:
            break
        temp_sentences = text.split(sep)
        if len(temp_sentences) > 1:
            sentences = [s + sep for s in temp_sentences[:-1]]
            sentences.append(temp_sentences[-1])
            break

    if not sentences:
        # 문장 구분이 안 되면 강제로 자르기
        sentences = [text[i:i+max_length] for i in range(0, len(text), max_length)]

    chunks = []
    current_chunk = ""

    for sentence in sentences:
        sentence = sentence.strip()
        if not sentence:
            continue

        # 현재 청크에 추가했을 때 max_length를 초과하면 새 청크 시작
        if len(current_chunk) + len(sentence) > max_length and current_chunk:
            chunks.append(current_chunk.strip())
            current_chunk = sentence
        else:
            current_chunk += " " + sentence if current_chunk else sentence

    # 마지막 청크 추가
    if current_chunk:
        chunks.append(current_chunk.strip())

    return chunks

def text_to_speech(client, text, output_file, model="tts-1", voice="alloy"):
    """
    텍스트를 음성으로 변환

    Args:
        client: OpenAI 클라이언트
        text: 변환할 텍스트
        output_file: 출력 파일 경로
        model: 사용할 모델 (tts-1: 빠름, tts-1-hd: 고품질)
        voice: 사용할 음성 (alloy, echo, fable, onyx, nova, shimmer)
    """
    # 텍스트가 너무 길면 분할
    chunks = split_text(text, max_length=4000)

    if len(chunks) == 1:
        # 단일 청크는 직접 변환
        response = client.audio.speech.create(
            model=model,
            voice=voice,
            input=text
        )
        response.stream_to_file(output_file)
    else:
        # 여러 청크는 개별 파일로 저장 후 첫 번째 것만 유지 (간단한 구현)
        # 나중에 ffmpeg로 합칠 수 있음
        print(f"   ⚠️  텍스트가 길어서 {len(chunks)}개 청크로 분할됨 (첫 번째 청크만 저장)")

        response = client.audio.speech.create(
            model=model,
            voice=voice,
            input=chunks[0]
        )
        response.stream_to_file(output_file)

        # 추가 청크는 별도 파일로 저장
        for i, chunk in enumerate(chunks[1:], start=1):
            chunk_file = output_file.replace('.mp3', f'_part{i+1}.mp3')
            response = client.audio.speech.create(
                model=model,
                voice=voice,
                input=chunk
            )
            response.stream_to_file(chunk_file)
            print(f"   📝 추가 파트 저장: {chunk_file}")

def batch_tts(input_dir, output_dir, api_key, model="tts-1", voice="alloy"):
    """
    지정된 디렉토리의 모든 txt 파일을 음성으로 변환

    Args:
        input_dir: txt 파일이 있는 디렉토리
        output_dir: 음성 파일을 저장할 디렉토리
        api_key: OpenAI API 키
        model: 사용할 모델 (tts-1 또는 tts-1-hd)
        voice: 사용할 음성
    """

    # OpenAI 클라이언트 초기화
    client = OpenAI(api_key=api_key)

    # 출력 디렉토리 생성
    os.makedirs(output_dir, exist_ok=True)

    print(f"OpenAI TTS 초기화 완료!")
    print(f"사용 모델: {model}")
    print(f"사용 음성: {voice}\n")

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
            output_file = os.path.join(output_dir, f"{base_name}.mp3")

            print(f"[{idx}/{len(txt_files)}] 🎤 처리 중: {Path(txt_file).name}")
            print(f"   텍스트 길이: {len(clean)} 글자")
            print(f"   텍스트 미리보기: {clean[:80]}{'...' if len(clean) > 80 else ''}")

            # TTS 변환
            text_to_speech(client, clean, output_file, model, voice)

            print(f"   ✅ 저장 완료: {output_file}\n")
            success_count += 1

        except Exception as e:
            print(f"[{idx}/{len(txt_files)}] ❌ 오류 발생: {Path(txt_file).name}")
            print(f"   오류 내용: {e}\n")
            error_count += 1
            continue

    print("=" * 60)
    print("🎉 모든 파일 처리가 완료되었습니다!")
    print(f"📊 성공: {success_count}개, 실패: {error_count}개")
    print(f"📂 출력 디렉토리: {output_dir}")

def main():
    """메인 함수"""
    # 설정
    INPUT_DIR = "1"  # txt 파일이 있는 디렉토리
    OUTPUT_DIR = "output_audio"  # 음성 파일을 저장할 디렉토리

    # OpenAI API 키 (환경 변수에서 가져오기)
    API_KEY = os.getenv("OPENAI_API_KEY")
    if not API_KEY:
        print("❌ OPENAI_API_KEY 환경 변수가 설정되지 않았습니다.")
        print("   export OPENAI_API_KEY='your-api-key' 를 실행하거나 .env 파일을 생성하세요.")
        return

    # 모델 선택
    # tts-1: 빠른 속도
    # tts-1-hd: 고품질 (더 비쌈)
    MODEL = "tts-1"

    # 음성 선택
    # alloy, echo, fable, onyx, nova, shimmer
    # 한국어에 적합한 음성: nova (여성), onyx (남성)
    VOICE = "nova"

    print("=" * 60)
    print("🎙️  배치 TTS 더빙 스크립트 (OpenAI TTS)")
    print("=" * 60)
    print(f"입력 디렉토리: {INPUT_DIR}")
    print(f"출력 디렉토리: {OUTPUT_DIR}")
    print(f"모델: {MODEL}")
    print(f"음성: {VOICE}")
    print("=" * 60)
    print()

    # 배치 처리 실행
    batch_tts(INPUT_DIR, OUTPUT_DIR, API_KEY, MODEL, VOICE)

if __name__ == "__main__":
    main()
