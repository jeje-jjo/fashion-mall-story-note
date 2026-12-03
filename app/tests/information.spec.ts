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
