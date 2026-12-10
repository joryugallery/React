"""한반도의 새 v2 기능 테스트 (Playwright).
실행: 앱 폴더를 http://localhost:8810 으로, mock Apps Script를 http://localhost:8770 으로 띄운 뒤
      python3 tests/test_app.py
"""
import asyncio, re, sys
from playwright.async_api import async_playwright, expect

BASE = "http://localhost:8810/"
API = "http://localhost:8770/exec"
results = []


def check(name, ok, detail=""):
    results.append((name, bool(ok), detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail and not ok else ""))


async def new_page(br, errors):
    ctx = await br.new_context(viewport={"width": 1440, "height": 900})
    pg = await ctx.new_page()
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and "404" not in m.text and errors.append(m.text))
    pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
    return ctx, pg


async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        errors = []
        ctx, pg = await new_page(br, errors)
        await pg.goto(BASE + "index.html")
        await pg.wait_for_selector(".bird-card")
        cards = pg.locator(".cards .bird-card")

        # 1 도감
        check("도감: 70종 카드 표시", await cards.count() == 70)
        search = pg.get_by_role("searchbox", name="새 검색")
        await search.fill("가창")
        check("검색: '가창' → 1종", await cards.count() == 1)
        await search.fill("ㄱㅊㅇㄹ")
        check("초성 검색: 'ㄱㅊㅇㄹ' → 가창오리", "가창오리" in (await pg.locator(".cards").inner_text()))
        await search.fill("")
        await pg.get_by_role("button", name=re.compile("^겨울철새")).click()
        check("분류 필터: 겨울철새 14종", await cards.count() == 14)
        await pg.get_by_role("button", name="전체", exact=True).click()
        check("필터 해제: 70종", await cards.count() == 70)

        # 2 즐겨찾기 (BirdCard actions)
        await pg.get_by_role("button", name="참새 즐겨찾기", exact=True).click()
        await pg.get_by_role("button", name=re.compile("^즐겨찾기만")).click()
        check("즐겨찾기만 보기 → 1종", await cards.count() == 1)
        await pg.reload(); await pg.wait_for_selector(".bird-card")
        check("즐겨찾기 새로고침 후 유지", await pg.get_by_role("button", name="참새 즐겨찾기 해제", exact=True).count() == 1)

        # 3 보기 방식 (variant)
        await pg.get_by_role("button", name="목록", exact=True).click()
        check("목록 보기 → BirdCard variant=list", await pg.locator(".bird-card--list").count() == 70)
        await pg.get_by_role("button", name="표", exact=True).click()
        check("표 보기 → MonthBar 70개", await pg.locator(".table .months").count() == 70)
        await pg.get_by_role("button", name="카드", exact=True).click()

        # 4 상세 (Modal + 주소)
        await pg.get_by_role("button", name="가창오리 상세 보기", exact=True).click()
        dlg = pg.get_by_role("dialog")
        check("상세 창 열림", await dlg.count() == 1 and "가창오리" in await dlg.inner_text())
        check("주소에 ?bird= 반영", "bird=" in pg.url)
        await pg.get_by_role("tab", name="생김새").click()
        check("상세 탭 전환", await pg.get_by_role("tab", name="생김새").get_attribute("aria-selected") == "true")
        # 포커스 가두기
        for _ in range(25):
            await pg.keyboard.press("Tab")
        inside = await pg.evaluate("document.querySelector('[role=dialog]').contains(document.activeElement)")
        check("Tab 이동이 창 안에서만 (포커스 가두기)", inside)
        # 겹친 창: 관찰 기록 폼
        await dlg.get_by_role("button", name="관찰 기록", exact=True).click()
        check("상세 위에 기록 폼 창 (Modal 2개)", await pg.get_by_role("dialog").count() == 2)
        await pg.keyboard.press("Escape")
        check("Esc → 가장 위 창만 닫힘", await pg.get_by_role("dialog").count() == 1)
        await dlg.get_by_role("button", name="관찰 기록", exact=True).click()
        form = pg.get_by_role("dialog").last
        await form.get_by_label("장소").fill("순천만 습지")
        await form.get_by_label("개체 수").fill("120")
        await form.get_by_role("button", name="기록 저장", exact=True).click()
        await pg.wait_for_timeout(200)
        check("기록 저장 → 상세에 내 기록 표시", "순천만 습지" in await pg.get_by_role("dialog").inner_text())
        await pg.keyboard.press("Escape")
        await pg.wait_for_timeout(300)
        check("Esc → 상세 닫힘, 주소에서 bird 제거", await pg.get_by_role("dialog").count() == 0 and "bird=" not in pg.url)
        await pg.goto(BASE + "index.html#/?bird=2"); await pg.wait_for_timeout(400)
        check("주소로 바로 상세 열기 (#/?bird=2 → 까치)", "까치" in await pg.get_by_role("dialog").inner_text())
        await pg.keyboard.press("Escape")

        # 5 빠른 기록 · 비교
        await pg.get_by_role("button", name="까치 오늘 관찰 기록", exact=True).click()
        check("눈 버튼 → 알림 표시", "까치 오늘 관찰" in await pg.locator(".toast").inner_text())
        for n in ["참새", "까치", "가창오리", "검독수리"]:
            await pg.get_by_role("button", name=f"{n} 비교에 담기", exact=True).click()
        check("비교는 3종까지 (4번째 막힘)", "3종까지" in await pg.locator(".toast").inner_text())
        await pg.get_by_role("button", name="비교함 열기", exact=True).click()
        check("비교 창에 3종", await pg.locator(".compare thead th").count() == 3)
        await pg.keyboard.press("Escape")

        # 6 캘린더
        await pg.get_by_role("link", name="계절 캘린더").click()
        await pg.get_by_role("button", name="7월", exact=True).click()
        check("캘린더 7월 → 51종", await pg.locator(".cal-row").count() == 51)
        await pg.get_by_role("button", name=re.compile("^여름철새")).click()
        n_summer = await pg.locator(".cal-row").count()
        check("캘린더 7월 + 여름철새 필터", 0 < n_summer <= 16, str(n_summer))
        await pg.go_back(); await pg.wait_for_timeout(300)
        check("뒤로 가기 → 도감 화면", await pg.locator("h1").inner_text() == "도감")
        await pg.go_forward(); await pg.wait_for_timeout(300)

        # 7 명소
        await pg.get_by_role("link", name="탐조 명소").click()
        check("명소 12곳", await pg.locator(".spot").count() == 12)
        await pg.get_by_role("searchbox", name="명소 검색").fill("순천")
        check("명소 검색 '순천' → 1곳", await pg.locator(".spot").count() == 1)
        await pg.locator(".spot .bird-card--compact").first.click()
        await pg.wait_for_timeout(300)
        check("대표 종 카드 → 상세 창", await pg.get_by_role("dialog").count() == 1)
        await pg.keyboard.press("Escape")

        # 8 관찰 일지
        await pg.get_by_role("link", name="관찰 일지").click()
        rows = pg.locator(".log__row")
        await pg.wait_for_selector(".log__row")
        check("일지: 기록 2건", await rows.count() == 2, str(await rows.count()))
        await pg.get_by_role("button", name="기록 추가", exact=True).click()
        f = pg.get_by_role("dialog")
        await f.get_by_label("새").select_option(label="두루미")
        await f.get_by_label("장소").fill("철원 평야")
        await f.get_by_role("button", name="기록 저장", exact=True).click()
        check("일지에서 기록 추가 → 3건", await rows.count() == 3)
        await pg.get_by_role("button", name="두루미 기록 수정", exact=True).click()
        await pg.get_by_role("dialog").get_by_label("장소").fill("철원 민통선")
        await pg.get_by_role("dialog").get_by_role("button", name="수정 저장", exact=True).click()
        check("기록 수정 반영", "철원 민통선" in await pg.locator(".log").inner_text())
        await pg.get_by_role("button", name="까치 기록 삭제", exact=True).click()
        await pg.wait_for_timeout(200)
        check("기록 삭제 → 2건", await rows.count() == 2)
        await pg.get_by_role("tab", name=re.compile("라이프리스트")).click()
        check("라이프리스트: BirdCard list 2종", await pg.locator(".bird-card--list").count() == 2)
        await pg.get_by_role("tab", name="통계").click()
        check("통계: StatTile 4개", await pg.locator(".stat").count() == 4)

        # 9 설정 · 동기화
        await pg.get_by_role("button", name="설정", exact=True).click()
        s = pg.get_by_role("dialog")
        await s.get_by_label("닉네임").fill("민재")
        await s.get_by_label("테마").select_option("dark")
        await s.get_by_label("웹 앱 주소").fill(API)
        await s.get_by_label("팀 코드").fill("birdteam")
        await s.get_by_role("button", name="연결 확인", exact=True).click()
        await expect(s.get_by_text(re.compile("연결됨"))).to_be_visible()
        check("Apps Script 연결 확인", True)
        await s.get_by_role("button", name="저장", exact=True).click()
        check("다크 테마 적용", await pg.evaluate("document.documentElement.dataset.theme") == "dark")
        await pg.get_by_role("tab", name=re.compile("기록")).first.click()
        # 기존 기록은 '나' 이름으로 남아 있으므로, 새 닉네임으로 1건 추가 후 동기화
        await pg.get_by_role("button", name="기록 추가", exact=True).click()
        await pg.get_by_role("dialog").get_by_label("새").select_option(label="황새")
        await pg.get_by_role("dialog").get_by_role("button", name="기록 저장", exact=True).click()
        await pg.get_by_role("button", name="동기화", exact=True).click()
        await expect(pg.locator(".syncbar")).to_contain_text("모든 기록이 동기화됨", timeout=5000)
        check("동기화: 닉네임 정하기 전 기록까지 모두 업로드", True)

        # 다른 사람(다른 브라우저)에서 팀 기록 받기
        ctx2, pg2 = await new_page(br, errors)
        await pg2.goto(BASE + "index.html#/journal")
        await pg2.wait_for_selector("h1")
        await pg2.evaluate(f"localStorage.setItem('kba.settings', JSON.stringify({{nickname:'지수', theme:'auto', apiUrl:'{API}', team:'birdteam'}}))")
        await pg2.reload(); await pg2.wait_for_selector(".syncbar")
        await pg2.get_by_role("button", name="동기화", exact=True).click()
        await pg2.wait_for_timeout(1200)
        await pg2.get_by_label("누구의 기록").select_option("all")
        txt = await pg2.locator(".page").inner_text()
        check("다른 사람 화면에서 팀 전체 기록에 '황새' 표시", "황새" in txt and "민재" in txt)
        check("다른 사람 기록에는 수정·삭제 버튼 없음", await pg2.get_by_role("button", name="황새 기록 삭제", exact=True).count() == 0)
        await ctx2.close()

        # 10 부품 견본 · 관리 페이지
        await pg.goto(BASE + "components.html")
        await pg.wait_for_selector(".gal__sec")
        check("부품 견본 페이지: 컴포넌트 13개", await pg.locator(".gal__sec").count() == 13, str(await pg.locator(".gal__sec").count()))
        await pg.get_by_role("button", name="Modal 열어 보기", exact=True).click()
        check("견본 Modal 열림·Esc 닫힘", await pg.get_by_role("dialog").count() == 1)
        await pg.keyboard.press("Escape")

        await pg.goto(BASE + "admin.html")
        check("관리 페이지는 jQuery 사용", await pg.evaluate("typeof window.jQuery") == "function")
        check("관리 페이지는 React를 불러오지 않음", await pg.evaluate("typeof window.React") == "undefined")
        await pg.get_by_role("button", name="기본 CSV 불러오기", exact=True).click()
        await pg.wait_for_selector("#table tbody tr")
        check("관리: 70줄 검사, 기본 데이터 오류 0", await pg.locator("#n-total").inner_text() == "70" and await pg.locator("#n-bad").inner_text() == "0")
        bad_csv = open("/home/claude/v2/korean-bird-atlas/data/birds.csv", encoding="utf-8-sig").read().splitlines()
        bad_csv[2] = bad_csv[2].replace(",1~12,", ",13~2,", 1)          # 잘못된 관찰월
        bad_csv[3] = "1" + bad_csv[3][bad_csv[3].index(","):]           # id 중복
        bad_csv[4] = bad_csv[4].replace(",1~12,", ",2026. 3. 10,", 1)    # 시트가 날짜로 바꾼 값
        open("/tmp/bad_birds.csv", "w", encoding="utf-8").write("\n".join(bad_csv))
        await pg.set_input_files("#file", "/tmp/bad_birds.csv")
        await pg.wait_for_timeout(400)
        check("관리: 오류 2줄 찾기 (관찰월, id 중복)", await pg.locator("#n-bad").inner_text() == "2", await pg.locator("#n-bad").inner_text())
        check("관리: 날짜로 바뀐 관찰월 자동 수정 후보", "3~10" in await pg.locator("#table").inner_text())
        await pg.get_by_label("오류·수정 후보만").check()
        check("관리: '오류·수정 후보만' 필터 → 3줄", await pg.locator("#table tbody tr").count() == 3, str(await pg.locator("#table tbody tr").count()))
        async with pg.expect_download() as dl:
            await pg.get_by_role("button", name="관찰월 고친 CSV 받기", exact=True).click()
        path = await (await dl.value).path()
        fixed = open(path, encoding="utf-8-sig").read()
        check("관리: 고친 CSV 내려받기", ",3~10," in fixed)

        check("페이지 오류 없음", not errors, "; ".join(errors[:3]))
        await br.close()

    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n{passed}/{len(results)} passed")
    sys.exit(0 if passed == len(results) else 1)

asyncio.run(main())
