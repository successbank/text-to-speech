# TTS MCP Server

OpenAI TTS API를 사용한 텍스트 음성 변환 MCP 서버

## 설치

```bash
npm install
npm run build
```

## 환경 설정

`.env` 파일에 OpenAI API 키 설정:

```
OPENAI_API_KEY=sk-your-api-key
```

## 기본 설정값

| 항목 | 기본값 | 설명 |
|------|--------|------|
| voice | alloy | 음성 종류 |
| model | tts-1 | TTS 모델 |
| speed | 1.0 | 재생 속도 |
| format | mp3 | 출력 형식 |

## 사용 가능한 음성

| 음성 | 설명 |
|------|------|
| alloy | 중성적, 균형잡힌 톤 (기본값) |
| echo | 남성적, 차분한 톤 |
| fable | 영국식 억양, 내레이션에 적합 |
| onyx | 깊고 낮은 남성 목소리 |
| nova | 여성적, 활기찬 톤 |
| shimmer | 여성적, 부드러운 톤 |

## 사용 가능한 모델

| 모델 | 설명 |
|------|------|
| tts-1 | 표준 품질, 빠른 속도 (기본값) |
| tts-1-hd | 고품질, 느린 속도 |

## 사용 가능한 형식

mp3, opus, aac, flac, wav, pcm

## 실행 방법

### MCP 서버로 실행

```bash
npm start
# 또는
node dist/index.js
```

### 단일 파일 변환

```bash
echo '{"method":"tools/call","params":{"name":"text_to_speech","arguments":{"text":"안녕하세요","voice":"alloy","model":"tts-1","speed":1.0,"format":"mp3"}},"jsonrpc":"2.0","id":1}' | node dist/index.js
```

### 파일에서 변환

```bash
echo '{"method":"tools/call","params":{"name":"file_to_speech","arguments":{"file_path":"./input.txt","voice":"alloy","model":"tts-1","speed":1.0,"format":"mp3"}},"jsonrpc":"2.0","id":1}' | node dist/index.js
```

### 배치 변환 (폴더 내 모든 txt 파일)

```bash
echo '{"method":"tools/call","params":{"name":"batch_files_to_speech","arguments":{"directory":"./texts","file_pattern":"*.txt","voice":"alloy","model":"tts-1","speed":1.0,"format":"mp3"}},"jsonrpc":"2.0","id":1}' | node dist/index.js
```

## 한국어 텍스트 전처리 기능

자동으로 적용되는 한국어 최적화:

### 날짜 변환
- `2025. 1. 13. ~ 2. 12.` → `2025년 1월 13일에서 2월 12일`
- `2025. 8.` → `2025년 8월`

### 숫자 범위 변환
- `19 ~ 34세` → `19에서 34세`
- `100 ~ 200만원` → `100에서 200만원`

### 전화번호 변환
- `042-612-8472` → `공사이, 육일이, 팔사칠이` (텍스트 뒤 일시정지 포함)
- `1544-3088` → `일오사사, 삼공팔팔`

### 목차 형식 변환
- `1-1. 제목 ··· 17` → `1다시1. 제목, 17페이지.`

### 괄호 처리
- `공인어학성적(영어)` → `공인어학성적, 영어,`
- `신속지원(Quick-pass)` → `신속지원, Quick-pass,`

### 영문 약어
- `TOEIC 730점` → `TOEIC, 730점`
- `OPIcIM2` → `OPIc, IM2`

### 특수문자 변환
- 원형 숫자 (①②③) → 일반 숫자 (1, 2, 3)
- URL을 읽기 쉬운 형태로 변환

## 출력 위치

생성된 오디오 파일은 `./output/` 폴더에 저장됩니다.

## 프로젝트 구조

```
tts_mcp/
├── src/
│   ├── index.ts          # MCP 서버 메인
│   ├── tts-client.ts     # OpenAI TTS 클라이언트
│   ├── text-processor.ts # 텍스트 전처리
│   └── types.ts          # 타입 정의
├── dist/                 # 빌드 결과물
├── output/               # 생성된 오디오 파일
├── .env                  # API 키 설정
├── config.json           # 설정 파일
├── package.json
└── tsconfig.json
```
