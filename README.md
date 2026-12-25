# Formwheel_Clicker

클릭을 통해 점수와 업그레이드를 쌓는 클릭 게임.

- 실행: https://semicolonxss.github.io/Formwheel_Clicker/
- 프로젝트 목록: https://semicolonxss.github.io/Formwheel/
- 진행 상태: https://semicolonxss.github.io/Formwheel_Check/

## 사용

브라우저에서 실행 링크를 여세요. 화면에 표시된 설명과 버튼으로 진행합니다. 온라인 기능은 Firebase 연결이 필요하며, 방 게임은 같은 코드로 참가합니다. 로컬 저장은 현재 브라우저에만 남습니다.

## 개발 및 검증

정적 HTML/JavaScript 프로젝트입니다. HTTP 서버로 제공하세요. Firebase 운영 설정·Rules는 이 저장소의 화면 파일만 배포해서 바뀌지 않습니다.

```sh
node scripts/check-syntax.cjs
```

첫 검사는 JavaScript 구문과 상대경로 파일 존재를 확인합니다. 모든 앱의 실제 멀티플레이와 운영 권한을 보증하는 검사는 아닙니다.

## 데이터 및 운영 보안

공통 안내: https://semicolonxss.github.io/Formwheel/privacy.html

닉네임·답안·점수·채팅 등이 서버에 저장될 수 있습니다. 새 보안 스키마와 서버 코드는 [Formwheel/firebase-security](https://github.com/SemicolonXSS/Formwheel/tree/main/firebase-security)에 준비했습니다. 현재 운영 적용 및 기존 경로 전환이 완료되었다고 가정하지 마세요. 계정/제공자 설정, 서버 보안 검증이 필요한 항목은 Check에서 별도로 남겨둡니다.

화면 마크업은 `index.html`, 앱별 스타일과 실행 코드는 `assets/`에 분리했습니다. 공통 UI는 Formwheel 저장소의 `shared/`를 사용합니다.

## 🎮 게임 가이드

**클릭 성장 게임** — 클릭으로 점수를 모아 업그레이드하며 업적과 리더보드 기록에 도전합니다.

### 플레이 방법

1. 클릭으로 점수 얻기
2. 클릭 파워와 자동 생산 업그레이드
3. 업적 확인
4. 리더보드 기록 확인

### 주요 기능

- 업그레이드
- 업적
- Prestige
- 시즌 기록 및 리더보드

> 지원 모드와 버튼 이름은 배포 버전에 따라 달라질 수 있습니다.

### FORM SAVE RECEIPT (Season 2)
기기 저장과 온라인 최고점 등록 확인을 별개로 표시합니다. 기기 저장 실패 시 경고하고, 온라인 등록은 Firebase 트랜잭션 응답의 점수를 확인한 뒤에만 완료로 표시합니다. 연결 실패 시 동일 계정에서 재등록할 수 있으며 사용자 UID별 기존 최고점 경로를 사용하므로 점수 중복 행을 생성하지 않습니다. 실제 게임 성과의 서버 검증을 의미하지 않으며 기존 Rules 및 1분 등록 제한은 그대로 유지합니다.
