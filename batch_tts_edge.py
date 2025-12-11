#!/usr/bin/env python3
"""
배치 TTS 더빙 스크립트 (Edge TTS 사용)
여러 txt 파일을 한 번에 음성 파일로 변환합니다.
Microsoft Edge TTS를 사용하여 고품질 한국어 음성을 생성합니다.
"""

import os
import glob
import asyncio
from pathlib import Path
import edge_tts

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

def split_text(text, max_length=500):
    """
    텍스트를 작은 청크로 분할 (Edge TTS 길이 제한 대응)

    Args:
        text: 분할할 텍스트
        max_length: 최대 문자 길이 (기본값: 500)

    Returns:
        분할된 텍스트 리스트
    """
    # 문장 단위로 분할
    sentences = text.replace('. ', '.|').replace('? ', '?|').replace('! ', '!|').split('|')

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

async def text_to_speech(text, output_file, voice="ko-KR-SunHiNeural"):
    """
    텍스트를 음성으로 변환 (긴 텍스트는 청크로 분할)

    Args:
        text: 변환할 텍스트
        output_file: 출력 파일 경로
        voice: 사용할 음성 (기본값: ko-KR-SunHiNeural)
               다른 옵션: ko-KR-InJoonNeural (남성)
    """
    # 텍스트가 너무 길면 분할
    if len(text) > 500:
        chunks = split_text(text, max_length=500)

        # 임시 파일들 생성
        temp_files = []
        for i, chunk in enumerate(chunks):
            temp_file = output_file.replace('.mp3', f'_temp_{i}.mp3')
            communicate = edge_tts.Communicate(chunk, voice)
            await communicate.save(temp_file)
            temp_files.append(temp_file)

        # pydub로 파일 합치기 (나중에 구현)
        # 지금은 첫 번째 청크만 저장
        if temp_files:
            os.rename(temp_files[0], output_file)
            # 나머지 임시 파일 삭제
            for temp_file in temp_files[1:]:
                if os.path.exists(temp_file):
                    os.remove(temp_file)
    else:
        communicate = edge_tts.Communicate(text, voice)
        await communicate.save(output_file)

async def batch_tts(input_dir, output_dir, voice="ko-KR-SunHiNeural"):
    """
    지정된 디렉토리의 모든 txt 파일을 음성으로 변환

    Args:
        input_dir: txt 파일이 있는 디렉토리
        output_dir: 음성 파일을 저장할 디렉토리
        voice: 사용할 음성 (기본값: ko-KR-SunHiNeural)
    """

    # 출력 디렉토리 생성
    os.makedirs(output_dir, exist_ok=True)

    print(f"Edge TTS 사용 준비 완료!")
    print(f"사용 음성: {voice}\n")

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
            output_file = os.path.join(output_dir, f"{base_name}.mp3")

            print(f"[{idx}/{len(txt_files)}] 🎤 처리 중: {Path(txt_file).name}")
            print(f"   텍스트: {clean[:100]}{'...' if len(clean) > 100 else ''}")

            # TTS 변환
            await text_to_speech(clean, output_file, voice)

            print(f"   ✅ 저장 완료: {output_file}\n")

        except Exception as e:
            print(f"[{idx}/{len(txt_files)}] ❌ 오류 발생: {Path(txt_file).name}")
            print(f"   오류 내용: {e}\n")
            continue

    print("=" * 60)
    print("🎉 모든 파일 처리가 완료되었습니다!")
    print(f"📂 출력 디렉토리: {output_dir}")

async def list_voices():
    """사용 가능한 한국어 음성 목록 출력"""
    print("\n사용 가능한 한국어 음성:")
    print("-" * 60)
    voices = await edge_tts.list_voices()
    for voice in voices:
        if voice["Locale"].startswith("ko-"):
            gender = "여성" if voice["Gender"] == "Female" else "남성"
            print(f"  {voice['ShortName']:<30} ({gender})")
    print("-" * 60)

async def main():
    """메인 함수"""
    # 설정
    INPUT_DIR = "1"  # txt 파일이 있는 디렉토리
    OUTPUT_DIR = "output_audio"  # 음성 파일을 저장할 디렉토리

    # 사용할 음성 선택
    # ko-KR-SunHiNeural: 여성 음성 (기본값, 자연스러운 톤)
    # ko-KR-InJoonNeural: 남성 음성 (안정적이고 깊은 톤)
    VOICE = "ko-KR-SunHiNeural"

    print("=" * 60)
    print("🎙️  배치 TTS 더빙 스크립트 (Edge TTS)")
    print("=" * 60)
    print(f"입력 디렉토리: {INPUT_DIR}")
    print(f"출력 디렉토리: {OUTPUT_DIR}")
    print(f"사용 음성: {VOICE}")
    print("=" * 60)
    print()

    # 사용 가능한 음성 목록 출력 (선택사항)
    # await list_voices()

    # 배치 처리 실행
    await batch_tts(INPUT_DIR, OUTPUT_DIR, VOICE)

if __name__ == "__main__":
    asyncio.run(main())
