# 단계별 상담 비디오 파일 가이드

이 폴더는 단계별 상담에서 사용할 비디오 파일들을 저장하는 곳입니다.

## 현재 파일 구조

```
public/videos/guided-consultation/
├── step-1-info.mp4              # 1단계: 정보개요 비디오 (완료)
├── step-2-process-part1.mp4     # 2단계: 수술과정이해 1/3 (완료)
├── step-2-process-part2.mp4     # 2단계: 수술과정이해 2/3 (완료)
├── step-2-process-part3.mp4     # 2단계: 수술과정이해 3/3 (완료)
├── step-3-lens.mp4              # 3단계: 인공수정체결정 비디오 (예정)
├── step-4-care.mp4              # 4단계: 수술후관리 비디오 (예정)
├── step-5-complications.mp4     # 5단계: 합병증이해 비디오 (예정)
└── README.md                    # 이 파일
```

## 현재 구현된 기능

### ✅ 완료된 기능

**1단계 - 정보개요**
- 1단계 질문 클릭 시 `step-1-info.mp4` 재생
- 단일 비디오 재생 완료

**2단계 - 수술과정이해**
- 2단계 질문 클릭 시 3개 파트 순차 재생
  1. `step-2-process-part1.mp4` (자동 재생)
  2. `step-2-process-part2.mp4` (이전 비디오 완료 후 자동 재생)
  3. `step-2-process-part3.mp4` (이전 비디오 완료 후 자동 재생)
- 비디오 컨트롤 제공 (재생/일시정지/볼륨 등)

### ⏳ 예정된 기능
- 3~5단계 비디오 재생 기능 (비디오 파일 준비 시 구현)

## 비디오 재생 방식

**단일 비디오 (1단계)**
- 질문 클릭 → 비디오 재생 → 완료

**멀티파트 비디오 (2단계)**
- 질문 클릭 → 파트1 재생 → 자동으로 파트2 재생 → 자동으로 파트3 재생 → 완료

## 추가 비디오 파일을 위한 확장

3~5단계 비디오가 준비되면 다음과 같이 추가:

```bash
# 단일 비디오인 경우
cp your-video.mp4 public/videos/guided-consultation/step-3-lens.mp4

# 멀티파트 비디오인 경우
cp your-video-part1.mp4 public/videos/guided-consultation/step-3-lens-part1.mp4
cp your-video-part2.mp4 public/videos/guided-consultation/step-3-lens-part2.mp4
```

그 후 `InteractiveAvatar.tsx`의 `getVideoSrc` 함수에 해당 단계 로직 추가 필요

## 비디오 사양

- **형식**: MP4 (H.264)
- **해상도**: 720p 이상 권장
- **종횡비**: 16:9
- **현재 파일 크기**: 4-11MB (웹 성능 최적화됨)
- **길이**: 2-4분 내외 (현재 업로드된 파일 기준)