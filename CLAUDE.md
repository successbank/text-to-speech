# CLAUDE.md

이 파일은 Claude Code (claude.ai/code)가 이 저장소의 코드를 작업할 때 참고할 가이드를 제공합니다.

# TTS 프로그램 개발 프로젝트 최적 인력 구성

## 프로젝트 특성 이해

다양한 음성 특성(성별, 연령, 톤, 속도, 분위기)을 지원하는 TTS 시스템은 **AI/ML 기술 + 음성학 전문성 + 사용자 경험**이 모두 중요한 복합 프로젝트입니다.

---

## 핵심 역할별 인력 구성

### 1. 기술 개발팀

| 역할 | 인원 | 주요 업무 |
|------|------|----------|
| **ML/AI 엔지니어** | 2-3명 | TTS 모델 개발, 음성 합성 알고리즘, 딥러닝 모델 학습 |
| **백엔드 개발자** | 1-2명 | API 설계, 서버 인프라, 음성 파일 처리 파이프라인 |
| **프론트엔드 개발자** | 1명 | 사용자 인터페이스, 음성 파라미터 조절 UI |

### 2. 음성/언어 전문팀

| 역할 | 인원 | 주요 업무 |
|------|------|----------|
| **음성학자/언어학자** | 1명 | 발음 규칙, 억양 패턴, 운율 설계 |
| **성우/음성 데이터 제공자** | 4-6명 | 남/여, 연령대별 원본 음성 녹음 |
| **음성 데이터 어노테이터** | 1-2명 | 음성 데이터 라벨링, 품질 검수 |

### 3. 기획/관리팀

| 역할 | 인원 | 주요 업무 |
|------|------|----------|
| **프로젝트 매니저** | 1명 | 일정 관리, 리소스 조율, 개발서버 상태 감독, 프로그램 개발 과정에서 github 관리 : https://github.com/successbank/text-to-speech.git  |
| **UX 디자이너** | 1명 | 사용자 경험 설계, 음성 선택 인터페이스 |
| **QA 엔지니어** | 1명 | 음성 품질 테스트, 다양한 상황 테스트 |

---

## 프로젝트 규모별 구성 옵션


```
ML 엔지니어 2명 + 풀스택 개발자 1명 + 음성 전문가 1명 + PM 1명
→ 외부 성우 용역, 기존 TTS 엔진(gTTS) 활용
```


## 음성 특성별 고려사항

| 음성 특성 | 필요 전문성 |
|----------|------------|
| **성별 (남/여)** | 각 성별 성우, 음역대별 모델 학습 |
| **연령대** | 어린이/청년/중년/노인 각각의 발성 특징 분석 |
| **톤/분위기** | 감정 분석 전문가, prosody(운율) 모델링 |
| **속도 조절** | 시간 축 변환 알고리즘 전문가 |

1. **Enhanced PDF MCP Server** - OpenAI GPT-4o를 사용하여 Claude가 PDF 파일을 읽고 분석할 수 있게 하는 Model Context Protocol 서버
2. **TTS 배치 더빙 시스템** - 텍스트 파일을 한국어 음성으로 일괄 변환하는 자동화 시스템 (gTTS 사용)

## 빌드 및 실행 명령어

```bash
# 의존성 설치
npm install

# TypeScript 빌드
npm run build

# 서버 실행
npm start

# 개발 모드 (빌드 + 실행)
npm run dev
```

## 환경 설정

`OPENAI_API_KEY` 환경 변수가 필요합니다. `.env` 파일을 생성하세요:
```
OPENAI_API_KEY=your_api_key_here
```

## 아키텍처

```
src/
├── index.ts          # MCP 서버 진입점, 도구 정의 및 요청 핸들러
├── pdf-reader.ts     # pdf-parse 라이브러리를 사용한 PDF 파일 읽기
└── openai-client.ts  # 분석을 위한 OpenAI GPT-4o 통합
```

### 주요 컴포넌트

- **MCP Server** (`index.ts`): 4개의 도구(`analyze_pdf`, `read_pdf`, `summarize_pdf`, `extract_key_points`)를 등록하고 stdio 전송을 처리합니다
- **PDFReader** (`pdf-reader.ts`): PDF 파일에서 텍스트 내용과 메타데이터를 추출합니다
- **OpenAIClient** (`openai-client.ts`): 분석을 위해 PDF 내용을 GPT-4o로 전송합니다

### MCP 도구

| 도구 | 용도 |
|------|---------|
| `analyze_pdf` | 사용자 프롬프트로 맞춤 AI 분석 |
| `read_pdf` | 원시 텍스트 및 메타데이터 추출 |
| `summarize_pdf` | 요약 생성 (간단/상세/포괄적) |
| `extract_key_points` | 번호가 매겨진 핵심 포인트 추출 |

## MCP 구성

Claude Code 통합을 위해 `~/.claude.json`에 추가하세요:
```json
{
  "mcpServers": {
    "enhanced-pdf-mcp": {
      "type": "stdio",
      "command": "node",
      "args": ["dist/index.js"],
      "env": {
        "OPENAI_API_KEY": "your_api_key"
      }
    }
  }
}
```

---

## TTS 배치 더빙 시스템

### 개요

Google Text-to-Speech (gTTS)를 사용하여 텍스트 파일을 한국어 음성으로 자동 변환하는 시스템입니다.

### 설치 요구사항

```bash
# Python 패키지 설치
pip install gtts pydub

# ffmpeg 설치 (속도 조절 기능 필요 시)
sudo apt update
sudo apt install ffmpeg
```

### 주요 파일 구조

```
프로젝트/
├── tts_config.json           # TTS 설정 파일 (엔진, 속도, 음성 등)
├── batch_tts_gtts.py         # 메인 배치 처리 스크립트
├── gtts_speed_tune.py        # 속도 튜닝 테스트 스크립트
├── sample_tts.py             # 기본 샘플 생성
├── sample_gtts.py            # gTTS 샘플 생성
├── fine_tune_onyx.py         # OpenAI Onyx 세부 튜닝
├── GTTS_사용가이드.md        # 상세 사용 가이드
├── 1/                        # 입력 txt 파일 디렉토리
│   ├── 2-3.txt
│   ├── 4-5.txt
│   └── ...
└── output_audio_gtts/        # 출력 MP3 파일 디렉토리 (자동 생성)
```

### 현재 설정 (tts_config.json)

- **엔진**: gTTS (Google Text-to-Speech)
- **언어**: 한국어 (ko)
- **TLD**: co.kr (Google 한국)
- **속도**: 1.00x (원본 속도)
- **비용**: 무료, 무제한

### 사용 방법

#### 1. 전체 배치 처리

모든 txt 파일을 한 번에 음성으로 변환:

```bash
python3 batch_tts_gtts.py
```

**처리 과정:**
- `1/` 디렉토리의 모든 txt 파일 읽기
- 줄 번호 자동 제거 (예: "1→" 형식)
- gTTS로 음성 생성
- `output_audio_gtts/` 디렉토리에 MP3 저장

#### 2. 속도 튜닝 (필요시)

다양한 속도로 샘플을 생성하여 최적 속도 선택:

```bash
python3 gtts_speed_tune.py
```

**생성되는 샘플:**
- 0.85x ~ 1.20x (15% 느림 ~ 20% 빠름)
- `voice_samples_gtts_speed/` 디렉토리에 저장
- 샘플을 들어보고 최적 속도 선택 후 `tts_config.json` 수정



### TTS 엔진 비교 및 샘플 스크립트

프로젝트는 여러 TTS 엔진을 테스트하여 최적의 음성을 선택할 수 있습니다:

| 스크립트 | 엔진 | 특징 |
|---------|------|------|
| `sample_gtts.py` | gTTS | 무료, 무제한, 안정적 |
| `sample_tts.py` | OpenAI TTS | 고품질, 6가지 음성, 유료 |
| `sample_tts_tuned.py` | OpenAI TTS | 다양한 모델과 속도 조합 |
| `fine_tune_onyx.py` | OpenAI TTS (Onyx) | 남성 음성 세부 튜닝 |
| `gtts_speed_tune.py` | gTTS | 속도 조절 테스트 |

### 설정 변경

`tts_config.json` 파일을 편집:

```json
{
  "engine": "gTTS",
  "settings": {
    "lang": "ko",
    "tld": "co.kr",
    "slow": false,
    "speed_factor": 1.0
  }
}
```

**주요 설정 항목:**
- `speed_factor`: 재생 속도 배율 (0.5 ~ 2.0)
- `tld`: 음성 변형 (co.kr, com, com.au, co.uk)
- `slow`: 느린 모드 활성화 (true/false)

### 출력 형식

- **파일 형식**: MP3
- **파일명**: 원본 txt 파일명과 동일 (예: 2-3.txt → 2-3.mp3)
- **파일 크기**: 약 300-800KB (텍스트 길이에 따라)
- **음질**: 고품질 한국어 음성

### 주의사항

1. **줄 번호 자동 제거**: txt 파일의 "1→" 형식 줄 번호는 자동으로 제거됩니다
2. **빈 파일 스킵**: 내용이 없는 파일은 자동으로 건너뜁니다
3. **덮어쓰기**: 같은 이름의 MP3 파일이 있으면 덮어씁니다
4. **무료 사용**: gTTS는 API 키 없이 무료로 무제한 사용 가능

### 문제 해결

**ffmpeg 오류 발생 시:**
```bash
sudo apt update
sudo apt install ffmpeg
```

**속도 조절이 필요한 경우:**
- `gtts_speed_tune.py` 실행하여 샘플 생성
- 최적 속도 선택 후 `tts_config.json`의 `speed_factor` 수정

**음성 톤 변경이 필요한 경우:**
- `tts_config.json`의 `tld` 값 변경 (co.kr, com, com.au, co.uk)

### 자세한 사용법

상세한 사용 방법은 `GTTS_사용가이드.md` 파일을 참조하세요.