# 배치 TTS 더빙 스크립트 사용 가이드

Fish Speech를 사용한 한국어 텍스트-음성 변환 자동화 스크립트입니다.

## 🚀 설치 방법

### 1. Python 설치 확인
```bash
python --version  # Python 3.8 이상 필요
```

### 2. 필요한 패키지 설치
```bash
pip install -r requirements-tts.txt
```

또는 개별 설치:
```bash
pip install transformers torch soundfile numpy
```

## 📖 사용 방법

### 기본 사용법

```bash
python batch_tts.py
```

### 디렉토리 구조

```
pdf-mcp/
├── batch_tts.py           # 메인 스크립트
├── requirements-tts.txt   # 필요 패키지 목록
├── 1/                     # 입력 txt 파일 디렉토리
│   ├── 2-3.txt
│   └── ...
└── output_audio/          # 출력 음성 파일 (자동 생성)
    ├── 2-3.wav
    └── ...
```

### 스크립트 커스터마이징

`batch_tts.py` 파일 하단에서 설정을 변경할 수 있습니다:

```python
# 설정
INPUT_DIR = "1"              # txt 파일이 있는 디렉토리
OUTPUT_DIR = "output_audio"  # 음성 파일을 저장할 디렉토리
```

## 🎯 기능

- ✅ 디렉토리 내 모든 txt 파일 자동 탐색
- ✅ 줄 번호 자동 제거 (예: "1→" 형식)
- ✅ Fish Speech 한국어 TTS 변환
- ✅ WAV 형식으로 저장
- ✅ 진행 상황 실시간 표시

## ⚙️ Fish Speech 정보

- **모델**: fishaudio/fish-speech-1.4
- **한국어 지원**: 20,000시간 이상의 한국어 음성 데이터로 학습
- **라이선스**: CC-BY-NC-SA-4.0 (비상업적 용도)
- **품질**: 자연스러운 한국어 음성 합성

## 🔧 문제 해결

### 모델 로딩 실패 시

Fish Speech가 작동하지 않으면 대안으로 **edge-tts** 사용:

```bash
pip install edge-tts
```

edge-tts 스크립트 생성이 필요하면 요청해주세요.

### GPU 메모리 부족

CPU 모드로 강제 실행:
```python
tts = pipeline("text-to-speech", model=model_name, device="cpu")
```

### 오디오 파일 형식 변환

WAV를 MP3로 변환하려면:
```bash
pip install pydub
# 또는 ffmpeg 사용
```

## 📝 샘플 출력

```
============================================================
🎙️  배치 TTS 더빙 스크립트 (Fish Speech)
============================================================
입력 디렉토리: 1
출력 디렉토리: output_audio
============================================================

Fish Speech TTS 모델 로딩 중: fishaudio/fish-speech-1.4
이 작업은 처음에 시간이 걸릴 수 있습니다...
모델 로딩 완료!

총 1개의 파일을 처리합니다.

[1/1] 🎤 처리 중: 2-3.txt
   텍스트: CONTENTS 1장 고졸채용기업 머리말 4 1. 통합고용세액공제 10...
   ✅ 저장 완료: output_audio/2-3.wav

============================================================
🎉 모든 파일 처리가 완료되었습니다!
📂 출력 디렉토리: output_audio
```

## 🎤 대안 TTS 옵션

### 1. edge-tts (Microsoft, 무료)
- 빠르고 고품질
- 여러 한국어 음성 선택 가능

### 2. gTTS (Google, 무료)
- 간단하고 안정적
- 기본 품질

### 3. Google Cloud TTS / Azure TTS (유료)
- 최고 품질
- API 키 필요
- 무료 tier 제공

## 📞 지원

문제가 발생하면 스크립트를 수정하거나 다른 TTS 엔진으로 변경할 수 있습니다.
