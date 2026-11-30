# 맛줄: 별점 말고 순위로 고르는 맛집

별점 대신 **1:1 비교**로 내 맛집 순위를 만들고, 비슷한 취향의 사람을 찾는 맛집 SNS 웹앱입니다.
빌드 과정 없이 `index.html`, `app.js`, `config.js` 세 파일로 돌아갑니다.

## 기능
| 탭 | 내용 |
|---|---|
| 홈 · 근처 3대장 | 현재 위치 반경(300m/500m/1km) 안에서 비교 승률이 높은 3곳. 카카오 지도 위에 표시 |
| 홈 · 상황 맞춤 | 실시간 날씨(Open-Meteo)와 시간대에 맞는 메뉴 추천. 날씨는 직접 바꿔볼 수도 있음 |
| 비교하기 | 다녀온 곳을 내 리스트와 둘씩 비교해 자리를 찾음(최대 log₂(n+1)번). 카카오 검색으로 식당 찾기 |
| 내 순위 | 로그인하면 서버에 저장되어 다른 기기에서도 보임 |
| 취향 | 공통으로 가본 곳의 순서 일치도로 닮은 사용자 찾기, 팔로우, 그 사람들의 상위권 추천 |

키를 하나도 넣지 않으면 성수동 예시 식당과 예시 사용자로 동작합니다. 키는 각각 따로 켜집니다.

## 설정하기

### 1. 카카오 지도 · 식당 검색
1. https://developers.kakao.com 에서 애플리케이션 추가
2. **앱 설정 → 플랫폼 → Web** 에 사이트 도메인 등록 (예: `https://아이디.github.io`, 로컬 테스트는 `http://localhost:8000`)
3. **제품 설정 → 카카오맵** 사용 설정을 켬
4. **앱 키 → JavaScript 키**를 `config.js`의 `kakaoJsKey`에 넣기

### 2. 날씨
설정할 필요가 없습니다. 키가 필요 없는 [Open-Meteo](https://open-meteo.com)를 씁니다.

### 3. 로그인 · 서버 DB (Supabase)
1. https://supabase.com 에서 새 프로젝트 만들기 (무료 플랜 가능)
2. **SQL Editor**에 [`supabase/schema.sql`](supabase/schema.sql) 내용을 붙여넣고 Run
3. **Authentication → URL Configuration**의 Site URL과 Redirect URLs에 사이트 주소 추가
4. **Project Settings → API**의 Project URL과 `anon` `public` 키를 `config.js`에 넣기
   - `service_role` 키는 절대 넣지 마세요. anon 키는 공개용이고, 데이터는 RLS 정책이 보호합니다.

로그인은 이메일 로그인 링크(비밀번호 없음) 방식입니다.

### 4. 인터넷에 올리기 (GitHub Pages)
1. 지금 기본 브랜치(`ccr-e6a5ccfe-47lay4`)나 `main`에 push하면 배포 대상이 됩니다
2. 저장소 **Settings → Pages → Source**를 **GitHub Actions**로 바꾸기
3. push하거나 Actions 탭에서 "Run workflow"를 누르면 `.github/workflows/pages.yml`이 자동으로 배포합니다 (주소: `https://haeorumyss3.github.io/my/`)
   - 비공개 저장소의 Pages는 유료 플랜에서만 됩니다. 이때는 Netlify나 Vercel에 폴더를 올려도 됩니다.
4. 배포된 주소를 카카오 플랫폼 도메인과 Supabase Redirect URL에 등록

### 로컬에서 실행
```bash
python3 -m http.server 8000   # 그 후 http://localhost:8000
```
파일을 더블클릭해서 열면(`file://`) 위치와 카카오 지도가 동작하지 않습니다.

## 알아둘 점
- 위치 권한을 거부하면 성수동을 기준으로 보여줍니다.
- 지금은 모든 순위를 한 번에 불러와 브라우저에서 계산합니다. 사용자가 수백 명을 넘으면 서버 쪽 집계(Supabase 함수)로 옮겨야 합니다.
