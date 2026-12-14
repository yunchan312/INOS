import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { MeetingService, MEETING_INVITE_QUEUE, DISCUSSION_GENERATION_QUEUE } from './meeting.service';
import { MeetingController } from './meeting.controller';
import { MeetingInviteProcessor } from './queues/meeting-invite.processor';
import { DiscussionProcessor } from './queues/discussion.processor';
import {
  MEETING_AUTO_FINISH_QUEUE,
  MeetingAutoFinishProcessor,
} from './queues/meeting-auto-finish.processor';
import { AuthModule } from '../auth/auth.module';
import { GroupModule } from '../group/group.module';
import { NotificationModule } from '../notification/notification.module';
import { SeojiModule } from '../seoji/seoji.module';
import { TmdbModule } from '../tmdb/tmdb.module';

@Module({
  imports: [
    AuthModule,
    GroupModule,
    NotificationModule,
    SeojiModule,
    TmdbModule,
    BullModule.registerQueue(
      { name: MEETING_INVITE_QUEUE },
      { name: DISCUSSION_GENERATION_QUEUE },
      { name: MEETING_AUTO_FINISH_QUEUE },
    ),
  ],
  controllers: [MeetingController],
  providers: [
    MeetingService,
    MeetingInviteProcessor,
    DiscussionProcessor,
    MeetingAutoFinishProcessor,
  ],
  exports: [MeetingService],
})
export class MeetingModule {}
