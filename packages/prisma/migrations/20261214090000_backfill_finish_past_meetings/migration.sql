-- 데이터 백필: 날짜가 지났는데 '모임 종료'를 누르지 않아 CONFIRMED로 남은 모임을 DONE으로 전환한다.
-- 종료 버튼은 모임 당일에만 보였기 때문에, 당일에 누르지 않은 모임은 서가에 영영 쌓이지 않았다.
-- confirmedDate는 한국 날짜를 UTC 자정으로 저장하므로, 한국 기준 오늘 이전 날짜면 지난 모임이다.
-- 이후에는 서버의 meeting-auto-finish 스케줄러가 같은 기준으로 매시간 처리한다.
UPDATE "meetings"
SET "status" = 'DONE', "updatedAt" = NOW()
WHERE "status" = 'CONFIRMED'
  AND "confirmedDate" IS NOT NULL
  AND "confirmedDate" < (NOW() AT TIME ZONE 'Asia/Seoul')::date;
