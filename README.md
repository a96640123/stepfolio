# STEPFOLIO

중·고등학생을 위한 개인 성장 기록 포트폴리오 앱입니다.

## 실행

```bash
npm install
npm run dev
```

현재는 별도 계정 없이 핵심 UX를 확인할 수 있는 로컬 데모 모드입니다. 새 활동과 작성 중인 임시 기록은 브라우저 `localStorage`에 저장됩니다. 실제 배포 시 `.env.example`을 참고해 Supabase 환경 변수를 설정하고 `supabase/schema.sql`을 적용하세요.
