# 모바일 개발 규칙

저장소 루트에서 Node 22.19 이상과 pnpm 11을 사용해 `pnpm install --frozen-lockfile`을 실행한다. 설치 시 Husky가 활성화되고 Expo 카메라 패치가 적용된다.

1. GitHub 이슈 양식에 작업명(예: recipe-list)과 유형을 입력한다. Actions가 develop에서 `feat/#42-recipe-list` 형태로 브랜치를 만든다.
2. `git fetch origin` 후 `git switch 'feat/#42-recipe-list'`로 작업한다.
3. `feat: 레시피 목록 추가`는 `[FEAT] #42 레시피 목록 추가`로 바뀐다. feat, fix, style, refactor, test, docs, chore를 지원한다. 긴급 수정은 이슈 없이 `hotfix: 로그인 오류 수정`을 쓴다.
4. develop으로 PR을 열고 제목은 `[Feat] 레시피 목록 추가`, 본문은 `Closes #42` 형식으로 작성한다.
5. 팀원을 리뷰어로 지정하고 한 명 이상 승인 후 작성자가 병합한다. main은 출시용이다.
