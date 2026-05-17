import { Inject, Module, OnApplicationBootstrap } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AiModule } from './ai/ai.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MailerModule } from '@nestjs-modules/mailer';
import { ServeStaticModule } from '@nestjs/serve-static';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'path';
import { UsersModule } from './users/users.module';
import { User } from './users/entities/user.entity';
import { CronJob } from 'cron';
import { CronExpression, ScheduleModule, SchedulerRegistry } from '@nestjs/schedule';
import { JobModule } from './job/job.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
    }),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST', 'localhost'),
        port: configService.get<number>('DB_PORT', 5432),
        username: configService.get<string>('DB_USERNAME', 'postgres'),
        password: configService.get<string>('DB_PASSWORD', ''),
        database: configService.get<string>('DB_DATABASE', 'test'),
        entities: [User],
        synchronize: true,
      }),
    }),
    MailerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        transport: {
          host: configService.get<string>('MAIL_HOST'),
          port: Number(configService.get<string>('MAIL_PORT')),
          secure: configService.get<string>('MAIL_SECURE') === 'true',
          auth: {
            user: configService.get<string>('MAIL_USER'),
            pass: configService.get<string>('MAIL_PASS'),
          },
        },
        defaults: {
          from: configService.get<string>('MAIL_FROM'),
        },
      }),
    }),
    AiModule,
    UsersModule,
    JobModule
  ],
  controllers: [AppController],
  providers: [AppService],
  exports: [MailerModule],
})
export class AppModule implements OnApplicationBootstrap {
  @Inject(SchedulerRegistry)
  schedulerRegistry: SchedulerRegistry;

  async onApplicationBootstrap() {
    const job = new CronJob(CronExpression.EVERY_SECOND, () => {
      console.log('run job');
    });
    this.schedulerRegistry.addCronJob('job1', job);
    job.start();
    setTimeout(() => {
      this.schedulerRegistry.deleteCronJob('job1');
    }, 5000);

    const intervalRef = setInterval(() => {
      console.log('run interval job');
    }, 1000);
    this.schedulerRegistry.addInterval('interval1', intervalRef);
    setTimeout(() => {
      this.schedulerRegistry.deleteInterval('interval1');
    }, 5000);

    const timeoutRef = setTimeout(() => {
      console.log('run timeout job');
    }, 3000);
    this.schedulerRegistry.addTimeout('timeout1', timeoutRef);
    setTimeout(() => {
      this.schedulerRegistry.deleteTimeout('timeout1');
    }, 5000);
  }
}
