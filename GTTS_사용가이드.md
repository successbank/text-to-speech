# gTTS 배치 더빙 사용 가이드

Google Text-to-Speech를 사용한 한국어 음성 합성 가이드입니다.

## 📋 설정 정보

**현재 설정:** `tts_config.json`
- **엔진:** gTTS (Google Text-to-Speech)
- **언어:** 한국어 (ko)
- **지역:** 한국 (.co.kr)
- **속도:** 1.00x (원본 속도)
- **모드:** 기본 속도 (느린 모드 아님)

## 🚀 사용 방법

### 1. 전체 배치 처리

모든 txt 파일을 한 번에 음성으로 변환:

```bash
python3 batch_tts_gtts.py
```

**처리 내용:**
- `1/` 디렉토리의 모든 txt 파일 읽기
- `output_audio_gtts/` 디렉토리에 MP3 파일 생성
- 줄 번호 자동 제거
- 진행 상황 실시간 표시

### 2. 샘플 테스트 (다양한 속도)

속도 튜닝이 필요한 경우:

```bash
python3 gtts_speed_tune.py
```

**생성되는 샘플:**
- 0.85x ~ 1.20x (15% 느림 ~ 20% 빠름)
- `voice_samples_gtts_speed/` 디렉토리에 저장

## ⚙️ 설정 변경

`tts_config.json` 파일을 편집하여 설정 변경:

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

**변경 가능한 설정:**

| 설정 | 옵션 | 설명 |
|------|------|------|
| `lang` | ko | 한국어 (변경 불필요) |
| `tld` | com, co.kr, com.au, co.uk | 음성 변형 (약간 다름) |
| `slow` | false, true | 느린 모드 활성화 여부 |
| `speed_factor` | 0.5 ~ 2.0 | 재생 속도 배율 |

## 📂 디렉토리 구조

```
pdf-mcp/
├── tts_config.json              # 설정 파일 ⭐
├── batch_tts_gtts.py            # 메인 배치 처리 스크립트 ⭐
├── gtts_speed_tune.py           # 속도 튜닝 스크립트
├── 1/                           # 입력 txt 파일들
│   ├── 2-3.txt
│   ├── 4-5.txt
│   └── ...
├── output_audio_gtts/           # 출력 음성 파일 (자동 생성)
│   ├── 2-3.mp3
│   ├── 4-5.mp3
│   └── ...
└── voice_samples_gtts_speed/    # 속도 테스트 샘플들
```

## 💡 gTTS 장점

- ✅ **완전 무료** - API 키 불필요
- ✅ **무제한 사용** - 요금 걱정 없음
- ✅ **안정적** - Google의 검증된 엔진
- ✅ **자연스러운 발음** - 한국어 발음 정확
- ✅ **간단한 사용** - 복잡한 설정 불필요

## 🔧 문제 해결

### 1. ffmpeg 오류

```
[Errno 2] No such file or directory: 'ffprobe'
```

**해결:**
```bash
sudo apt update
sudo apt install ffmpeg
```

### 2. 속도 조절이 필요한 경우

**현재 속도가 너무 느리면:**
```json
"speed_factor": 1.1  // 10% 빠르게
```

**현재 속도가 너무 빠르면:**
```json
"speed_factor": 0.9  // 10% 느리게
```

### 3. 음성 톤 변경

`tld` 설정 변경:
- `.com` - 글로벌 Google (기본)
- `.co.kr` - 한국 Google (자연스러움) ⭐
- `.com.au` - 호주 Google
- `.co.uk` - 영국 Google

## 📝 작업 순서 예시

1. **샘플 테스트** (처음 한 번만)
   ```bash
   python3 gtts_speed_tune.py
   ```
   - 생성된 샘플들을 들어보고 최적 속도 선택
   - `tts_config.json`의 `speed_factor` 수정

2. **전체 배치 처리**
   ```bash
   python3 batch_tts_gtts.py
   ```
   - 모든 txt 파일을 음성으로 변환
   - `output_audio_gtts/` 확인

3. **필요시 재처리**
   - 설정 변경 후 다시 실행
   - 기존 파일은 덮어쓰기됨

## 🎯 권장 워크플로우

### 첫 번째 실행:
1. `gtts_speed_tune.py` 실행
2. 샘플 듣기
3. `tts_config.json` 설정 확인/수정
4. `batch_tts_gtts.py` 실행

### 이후 실행:
- `batch_tts_gtts.py`만 실행

## 📊 성능 및 비용

- **처리 속도:** 텍스트 길이에 따라 다름 (보통 파일당 2-5초)
- **비용:** 무료
- **제한:** 없음
- **품질:** 고품질 MP3
- **파일 크기:** 약 300-800KB per 파일 (길이에 따라)

## 🆚 다른 TTS 엔진과 비교

| 엔진 | 비용 | 품질 | 속도조절 | 음성선택 |
|------|------|------|----------|----------|
| **gTTS** | 무료 | 양호 | 수동 | 제한적 |
| OpenAI | 유료 | 최고 | 자동 | 6가지 |
| Edge TTS | 무료 | 우수 | 자동 | 다양 |

**gTTS 선택 이유:**
- 무료, 무제한
- 안정적
- 설정 간단
- API 키 불필요

---

문의사항이 있으면 스크립트를 수정하거나 설정을 조정할 수 있습니다.
