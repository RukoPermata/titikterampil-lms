import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { GoogleOAuthService } from './google-oauth.service';
import { MailService } from './mail.service';
import { ProfileService } from './profile.service';

@Module({
  controllers: [AuthController],
  providers: [AuthService, MailService, GoogleOAuthService, ProfileService],
  exports: [AuthService, MailService, GoogleOAuthService, ProfileService],
})
export class AuthModule {}
