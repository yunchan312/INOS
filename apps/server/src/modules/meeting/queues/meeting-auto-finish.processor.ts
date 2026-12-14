import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger, OnModuleInit } from '@nestjs/common';
import { MeetingStatus } from '@prisma/client';
import { Queue } from 'bullmq';
import { PrismaService } from '../../../prisma/prisma.service';

export const MEETING_AUTO_FINISH_QUEUE = 'meeting-auto-finish';
const AUTO_FINISH_SCHEDULER_ID = 'finish-past-meetings';
// 매시 5분(한국 시각)에 확인 — 자정이 지나고 한 시간 안에는 전날 모임이 종료된다
const AUTO_FINISH_CRON = '5 * * * *';
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/**
 * confirmedDate는 한국 날짜를 UTC 자정으로 저장한다(parseDateOnly).
 * 이 값보다 이전이면 한국 기준으로 이미 지난 날짜의 모임이다.
 */
export function startOfTodayKst(now: Date): Date {
  const kstDate = new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
  return new Date(`${kstDate}T00:00:00.000Z`);
}

/**
 * 모임 날짜가 지났는데 아무도 '모임 종료'를 누르지 않은 모임을 DONE으로 전환한다.
 * 종료 버튼은 모임 당일에만 보이므로, 이 처리가 없으면 그 모임은 서가에 영영 쌓이지 않는다.
 */
@Processor(MEETING_AUTO_FINISH_QUEUE)
export class MeetingAutoFinishProcessor extends WorkerHost implements OnModuleInit {
  private readonly logger = new Logger(MeetingAutoFinishProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(MEETING_AUTO_FINISH_QUEUE) private readonly queue: Queue,
  ) {
    super();
  }

  async onModuleInit(): Promise<void> {
    // 같은 ID로 upsert하므로 서버가 여러 번 떠도 스케줄은 하나만 유지된다
    await this.queue.upsertJobScheduler(
      AUTO_FINISH_SCHEDULER_ID,
      { pattern: AUTO_FINISH_CRON, tz: 'Asia/Seoul' },
      { name: AUTO_FINISH_SCHEDULER_ID },
    );
  }

  async process(): Promise<void> {
    const { count } = await this.prisma.meeting.updateMany({
      where: {
        status: MeetingStatus.CONFIRMED,
        confirmedDate: { lt: startOfTodayKst(new Date()) },
      },
      data: { status: MeetingStatus.DONE },
    });
    if (count > 0) {
      this.logger.log(`지난 모임 ${count}건을 자동 종료했어요`);
    }
  }
}
