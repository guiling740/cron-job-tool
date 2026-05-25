import { forwardRef, Module } from '@nestjs/common';
import { JobService } from './job.service';
import { JobAgentService } from '../ai/job-agent.service';
import { ToolModule } from '../tool/tool.module';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [forwardRef(() => ToolModule), forwardRef(() => AiModule)],
  providers: [JobService],
  exports: [JobService],
})
export class JobModule {}
