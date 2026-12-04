import { expect, test } from "@playwright/test";

test("의류 상세에서 제작·활용·속성·궁합을 함께 보고 직접 수정한다", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("./");
  await page.locator('[data-cst="전체 옷"]:visible').click();
  if (!(await page.locator("#cloQ").count())) await page.locator('[data-act="cloqopen"]').click();
  await page.locator("#cloQ").fill("체크 A라인");
  // 12-02: 옷 줄 첫 줄 태그는 장르 하나, 둘째 줄은 아이콘, 펼치면 아이콘별 원래 태그. 즐겨찾기는 줄 끝 ☆
  const row = page.locator('[data-oclo="143"]').first().locator("xpath=ancestor::div[contains(@class,'row')][1]");
  await expect(row.locator(".t .tag")).toHaveCount(1);
  await row.locator('[data-clostar="143"]').click();
  await expect(page.locator('[data-clostar="143"]').first()).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});

for (const width of [320, 390, 768, 1440]) {
  test(`${width}px에서 정보가 많은 상세·편집창·손님·배틀을 사용할 수 있다`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.setViewportSize({ width, height: 900 });
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.goto("./");
    await page.locator('[data-cst="전체 옷"]:visible').click();
    if (!(await page.locator("#cloQ").count())) await page.locator('[data-act="cloqopen"]').click();
    await page.locator("#cloQ").fill("체크 A라인");
    await page.locator('[data-oclo="143"]').first().click();
    await fits();
    await page.locator('[data-tab="fac"]').click();
    await page.locator('[data-ofac="1"]').first().click();
    await expect(page.locator(".dv-host h4").first()).toContainText("상성 보통");  // 12-02 시설 상세는 상성만
    await fits();
    await page.locator('[data-tab="coord"]').click();
    await page.locator('[data-cochip]').first().click();
    // 패드·폰 폭에서는 요청이 한 줄로 접혀 있어서 눌러 펼친다
    if (await page.locator('[data-reqx]').count()) await page.locator('[data-reqx]').first().click();
    await expect(page.locator(".request-entry").first()).toContainText("상의");
    await fits();
    await page.locator('[data-act="comodal-x"]').click();
    await page.locator('[data-tab="tool"]').click();
    await page.locator('[data-rsub="ref"]').click();
    await page.locator('[data-refg="전투"]').click();
    await page.locator('.cfoldchips [data-cbt="0"]').click();
    await expect(page.getByRole("heading", { name: "상대 기준과 내 기록", exact: true })).toBeVisible();
    await fits();
    expect(errors).toEqual([]);
  });
}

test("도구 진행: 달 기록이 있으면 흐름 그래프가 나오고, 짚으면 그 달 값으로 바뀐다", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    const mk = (n: number, k: number) => { const m: Record<string, object> = {};
      for (let i = 0; i < n; i++) m[`${Math.floor((i + 3) / 12) + 1}-${(i + 3) % 12 + 1}`] = { rank: i * k, fc: i, bt: 0, fac: i, clo: i, co: i, cq: i };
      return m; };
    (window as any).__mockSeed = { "meta/round": { run: "runs/r3", n: 3, prevRun: "runs/r2" }, "runs/r3/ui/months": { m: mk(20, 2) }, "runs/r2/ui/months": { m: mk(40, 1) }, "runs/r1/ui/months": { m: mk(30, 3) } };
  });
  await page.goto("./");
  await page.locator('[data-tab="tool"]').click();
  await page.locator('[data-rsub="prog"]').click();
  await expect(page.locator(".pgc")).toHaveCount(7);
  await expect(page.locator(".pgc-when")).toHaveText("1년 4월 ~ 2년 11월");  // 기록 20달(1년 4월부터)
  const rank = page.locator('.pgc[data-pgc="rank"]');
  await expect(rank.locator(".pgc-v")).toHaveText("38");
  await expect(rank.locator(".pgc-l")).toHaveCount(2);  // 이번 회차 + 지난 회차
  await rank.locator(".pgc-plot").evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const box = (await rank.locator(".pgc-plot").boundingBox())!;
  await page.mouse.move(box.x + 1, box.y + 10);
  await expect(page.locator(".pgc-when")).toHaveText("1년 4월");
  await expect(rank.locator(".pgc-v")).toHaveText("0");
  await page.mouse.move(box.x + box.width / 2, box.y - 60);
  await expect(page.locator(".pgc-when")).toHaveText("1년 4월 ~ 2년 11월");
  // 지난 회차 여러 개 견주기: 바로 앞 회차는 처음부터, 그 앞 회차는 누르면 읽어 온다
  await page.locator('[data-pgcmp="1"]').click();
  await expect(rank.locator(".pgc-l")).toHaveCount(3);
  await page.locator('[data-pgcmp="2"]').click();
  await expect(rank.locator(".pgc-l")).toHaveCount(2);
  // 기간 고르기
  await page.locator('[data-pgmode="6"]').click();
  await expect(page.locator(".pgc-when")).toHaveText("2년 6월 ~ 2년 11월");
  await page.locator('[data-pgmode="pick"]').click();
  await page.locator('[data-pgsel="a"]').selectOption({ label: "1년 10월" });
  await page.locator('[data-pgsel="b"]').selectOption({ label: "2년 3월" });
  await expect(page.locator(".pgc-when")).toHaveText("1년 10월 ~ 2년 3월");
  await expect(page.locator('.pgc[data-pgc="rank"] .pgc-v')).toHaveText("22");
  expect(errors).toEqual([]);
});

test("넓은 화면에서 일반 옷을 다 만들면 가운데 팝업이 목표치·개량 옵션 반반으로 나온다", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.addInitScript(() => {
    const seed: Record<string, object> = {};
    for (let i = 1; i <= 500; i++) seed[`runs/r3/clo/c${i}`] = { done: true };
    (window as any).__mockSeed = seed;
  });
  await page.goto("./");
  const goal = page.locator('#fab [data-q="goal"]');
  await expect(page.locator("#quick .qdock")).toHaveCount(0);  // 늘 떠 있지 않고 버튼으로 엶
  await goal.click();
  await expect(page.locator("#quick .qdock")).toBeVisible();
  await expect(page.locator("#quick .qdock-c")).toHaveCount(2);
  await expect(goal).toHaveClass(/on/);  // 열려 있으면 고른 색
  await expect(page.locator('#quick [data-gutab="date"]')).toHaveCount(0);  // 날짜 탭 없음
  // 자격시험은 창 안에 그대로: 왼쪽 칸 위 [목표치 | 자격시험]
  await page.locator('#quick [data-gutab="exam"]').click();
  await expect(page.locator('#quick .qdock-c').first()).toHaveAttribute("aria-label", "자격시험");
  await page.locator('#quick [data-gutab="goal"]').click();
  await expect(page.locator('#quick .qdock-c').first()).toHaveAttribute("aria-label", "목표치");
  // 버튼을 다시 누르면 닫힘, 바깥을 눌러도 닫힘
  await goal.click();
  await expect(page.locator("#quick")).toBeHidden();
  await goal.click();
  await expect(page.locator("#quick .qdock")).toBeVisible();
  await page.mouse.click(1270, 10);
  await expect(page.locator("#quick")).toBeHidden();
  // 좁은 화면에서는 전처럼 탭이 있는 팝업
  await page.setViewportSize({ width: 390, height: 844 });
  await goal.click();
  await expect(page.locator("#quick .qdock")).toHaveCount(0);
  await expect(page.locator("#quick .gutabs")).toBeVisible();
  expect(errors).toEqual([]);
});

test("전투 세트를 다 채우면 안내가 눈에 띄게 뜨고 [코디로 이동]으로 전투 세트 보기에 간다", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("./");
  await page.waitForSelector("#clothesList [data-tclo]");
  const id = await page.locator("#clothesList [data-tclo]").first().getAttribute("data-tclo");
  await page.addInitScript(i => { (window as any).__mockSeed = { "ui/btsets": { list: [{ n: 1, g: "캐주얼", clothes: [Number(i)] }] } }; }, id);
  await page.reload();
  await page.locator(`#clothesList [data-tclo="${id}"]`).first().click();
  await expect(page.locator("#toast")).toHaveClass(/cheer/);
  await expect(page.locator("#toastMsg")).toContainText("[캐주얼] 전투 세트 1 완료");
  await expect(page.locator("#toastGo")).toHaveText("코디로 이동");
  await page.locator("#toastGo").click({ force: true });  // 동동 움직여서 '멈춤' 기다림을 건너뜀
  await expect(page.locator('nav.tabs button.on')).toContainText("코디");
  await expect(page.locator('[data-setall].on')).toHaveText("⚔ 전투 세트");
  expect(errors).toEqual([]);
});
