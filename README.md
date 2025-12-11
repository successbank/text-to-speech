# Enhanced PDF MCP Server

OpenAI API를 통합한 향상된 PDF MCP 서버입니다. PDF를 읽고 AI를 활용해 분석, 요약, 핵심 포인트 추출 등을 수행할 수 있습니다.

## 주요 기능

### 1. **analyze_pdf** - AI 기반 PDF 분석
PDF 파일을 읽고 사용자의 질문이나 요청사항에 따라 AI가 분석합니다.

**사용 예시:**
```
"1.pdf 파일을 읽고 주요 내용을 분석해줘"
"2.pdf에서 핵심 주장들을 요약해줘"
"이 PDF에서 통계 데이터를 찾아서 설명해줘"
```

### 2. **read_pdf** - PDF 텍스트 추출
PDF 파일의 모든 텍스트와 메타데이터를 추출합니다.

**사용 예시:**
```
"1.pdf의 내용을 모두 읽어줘"
"2.pdf의 메타데이터를 확인해줘"
```

### 3. **summarize_pdf** - AI 요약
PDF 문서를 자동으로 요약합니다. 요약 수준을 선택할 수 있습니다:
- `brief`: 간단한 2-3 문장 요약
- `detailed`: 상세한 요약 (기본값)
- `comprehensive`: 포괄적인 요약

**사용 예시:**
```
"1.pdf를 요약해줘"
"2.pdf를 상세하게 요약해줘"
"이 PDF의 간략한 요약을 보여줘"
```

### 4. **extract_key_points** - 핵심 포인트 추출
문서에서 가장 중요한 핵심 포인트들을 추출합니다.

**사용 예시:**
```
"1.pdf에서 핵심 포인트 5개를 뽑아줘"
"2.pdf의 주요 내용 10개를 리스트로 정리해줘"
```

## 설치 및 설정

### 1. 환경 변수 설정
`.env` 파일에 OpenAI API 키를 설정해야 합니다:

```env
OPENAI_API_KEY=sk-proj-your-api-key-here
```

### 2. 의존성 설치
```bash
npm install
```

### 3. 빌드
```bash
npm run build
```

### 4. MCP 서버 등록
```bash
# 기존 pdf-reader-mcp 제거 (있는 경우)
claude mcp remove "pdf-reader-mcp" -s user

# 새로운 enhanced-pdf-mcp 추가
claude mcp add --transport stdio enhanced-pdf-mcp --scope user -- node /mnt/c/Users/succe/Downloads/pdf-mcp/dist/index.js
```

### 5. 연결 확인
```bash
claude mcp list
```

출력 예시:
```
enhanced-pdf-mcp: node /mnt/c/Users/succe/Downloads/pdf-mcp/dist/index.js - ✓ Connected
```

## 프로젝트 구조

```
pdf-mcp/
├── src/
│   ├── index.ts           # MCP 서버 메인 파일
│   ├── pdf-reader.ts      # PDF 읽기 기능
│   └── openai-client.ts   # OpenAI API 클라이언트
├── dist/                  # 빌드된 JavaScript 파일
├── .env                   # 환경 변수 (API 키)
├── package.json           # 프로젝트 설정
├── tsconfig.json          # TypeScript 설정
└── README.md             # 이 파일
```

## 사용 가능한 도구 (Tools)

### `analyze_pdf`
**Parameters:**
- `path` (required): PDF 파일 경로
- `prompt` (required): 분석 요청 내용
- `include_metadata` (optional): 메타데이터 포함 여부 (기본값: true)

### `read_pdf`
**Parameters:**
- `path` (required): PDF 파일 경로
- `include_metadata` (optional): 메타데이터 포함 여부 (기본값: true)

### `summarize_pdf`
**Parameters:**
- `path` (required): PDF 파일 경로
- `detail_level` (optional): 요약 수준 - "brief", "detailed", "comprehensive" (기본값: "detailed")

### `extract_key_points`
**Parameters:**
- `path` (required): PDF 파일 경로
- `num_points` (optional): 추출할 핵심 포인트 개수 (기본값: 5)

## 기술 스택

- **TypeScript**: 타입 안전성을 위한 언어
- **@modelcontextprotocol/sdk**: MCP 프로토콜 구현
- **pdf-parse**: PDF 파일 파싱
- **openai**: OpenAI API 클라이언트
- **dotenv**: 환경 변수 관리

## 개발 명령어

```bash
# 빌드
npm run build

# 직접 실행 (테스트용)
npm start

# 개발 모드 (빌드 + 실행)
npm run dev
```

## AI 모델

현재 **GPT-4o** 모델을 사용하고 있습니다. 필요에 따라 `src/openai-client.ts`에서 모델을 변경할 수 있습니다:

```typescript
model: 'gpt-4o',  // 또는 'gpt-4-turbo', 'gpt-3.5-turbo' 등
```

## 주의사항

1. **API 비용**: OpenAI API 사용 시 비용이 발생할 수 있습니다.
2. **파일 경로**: PDF 파일 경로는 절대 경로 또는 현재 작업 디렉토리 기준 상대 경로를 사용할 수 있습니다.
3. **PDF 크기**: 매우 큰 PDF 파일의 경우 OpenAI API의 토큰 제한에 주의해야 합니다.

## 문제 해결

### MCP 서버가 연결되지 않는 경우
```bash
# 서버 상태 확인
claude mcp list

# 서버 재등록
claude mcp remove "enhanced-pdf-mcp" -s user
claude mcp add --transport stdio enhanced-pdf-mcp --scope user -- node /mnt/c/Users/succe/Downloads/pdf-mcp/dist/index.js
```

### OpenAI API 오류
- `.env` 파일에 올바른 API 키가 설정되어 있는지 확인
- API 키가 유효하고 사용 가능한 크레딧이 있는지 확인

### PDF 파일을 찾을 수 없는 경우
- 파일 경로가 정확한지 확인
- 절대 경로 사용을 권장

## 향후 개선 계획

- [ ] OCR 기능 추가 (이미지 기반 PDF 지원)
- [ ] 표(Table) 추출 기능
- [ ] 여러 PDF 파일 동시 분석
- [ ] 캐싱을 통한 성능 개선
- [ ] 다양한 AI 모델 지원 (Anthropic Claude 등)

## 라이센스

MIT License

## 기여

이슈나 풀 리퀘스트는 언제든 환영합니다!
