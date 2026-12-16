import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SessionAuthMiddleware } from './common/auth';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { CbtModule } from './modules/cbt/cbt.module';
import { GradingModule } from './modules/grading/grading.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { QuestionsModule } from './modules/questions/questions.module';
import { TryoutsModule } from './modules/tryouts/tryouts.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DatabaseModule,
    AuthModule,
    UsersModule,
    TryoutsModule,
    QuestionsModule,
    CbtModule,
    PaymentsModule,
    GradingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(SessionAuthMiddleware).forRoutes('*');
  }
}
