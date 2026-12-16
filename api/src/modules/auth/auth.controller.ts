import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  type AuthenticatedRequest,
  type AuthenticatedUser,
  AuthGuard,
  CurrentUser,
  extractCookieValue,
  extractSessionToken,
  getClearSessionCookieOptions,
  getSessionCookieOptions,
  OAUTH_STATE_COOKIE_NAME,
  OAUTH_STATE_MAX_AGE_MS,
  Roles,
  RolesGuard,
  SESSION_COOKIE_NAME,
} from '../../common/auth';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { OnboardingDto } from './dto/onboarding.dto';
import { RegisterDto } from './dto/register.dto';
import { ResendTwoFactorDto, VerifyTwoFactorDto } from './dto/two-factor.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { GoogleOAuthService } from './google-oauth.service';
import { ProfileService } from './profile.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly googleOAuthService: GoogleOAuthService,
    private readonly profileService: ProfileService,
  ) {}

  @Get('status')
  getStatus() {
    return this.authService.getModuleInfo();
  }

  @Post('register')
  async register(
    @Body() dto: RegisterDto,
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { sessionToken, response } = await this.authService.register(dto, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    res.cookie(SESSION_COOKIE_NAME, sessionToken, getSessionCookieOptions());
    return response;
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('2fa/verify')
  @HttpCode(HttpStatus.OK)
  async verifyTwoFactor(
    @Body() dto: VerifyTwoFactorDto,
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { sessionToken, response } = await this.authService.verifyTwoFactor(
      dto,
      {
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip,
      },
    );
    res.cookie(SESSION_COOKIE_NAME, sessionToken, getSessionCookieOptions());
    return response;
  }

  @Post('2fa/resend')
  @HttpCode(HttpStatus.OK)
  resendTwoFactor(@Body() dto: ResendTwoFactorDto) {
    return this.authService.resendTwoFactor(dto);
  }

  @Get('google')
  googleRedirect(@Res() res: Response) {
    const frontendUrl = this.googleOAuthService.getFrontendUrl();
    const authData = this.googleOAuthService.buildAuthorizationUrl();

    if (!authData) {
      const msg = encodeURIComponent(
        'Login Google belum dikonfigurasi di server (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET kosong).',
      );
      res.redirect(`${frontendUrl}/login?oauth_error=${msg}`);
      return;
    }

    res.cookie(OAUTH_STATE_COOKIE_NAME, authData.state, {
      ...getSessionCookieOptions(),
      maxAge: OAUTH_STATE_MAX_AGE_MS,
    });
    res.redirect(authData.url);
  }

  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') oauthError: string | undefined,
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
  ) {
    const frontendUrl = this.googleOAuthService.getFrontendUrl();
    const cookieState = extractCookieValue(req, OAUTH_STATE_COOKIE_NAME);
    res.clearCookie(OAUTH_STATE_COOKIE_NAME, getClearSessionCookieOptions());

    if (oauthError) {
      const msg = encodeURIComponent('Proses masuk dengan Google dibatalkan.');
      res.redirect(`${frontendUrl}/login?oauth_error=${msg}`);
      return;
    }

    if (!code || !this.googleOAuthService.verifyState(state, cookieState)) {
      const msg = encodeURIComponent(
        'Sesi otorisasi Google tidak valid atau kedaluwarsa. Silakan coba lagi.',
      );
      res.redirect(`${frontendUrl}/login?oauth_error=${msg}`);
      return;
    }

    try {
      const profile =
        await this.googleOAuthService.exchangeCodeForProfile(code);
      const { sessionToken, redirectPath } =
        await this.googleOAuthService.completeGoogleLogin(profile, {
          userAgent: req.headers['user-agent'],
          ipAddress: req.ip,
        });

      res.cookie(SESSION_COOKIE_NAME, sessionToken, getSessionCookieOptions());
      res.redirect(`${frontendUrl}${redirectPath}`);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Gagal masuk dengan akun Google.';
      res.redirect(
        `${frontendUrl}/login?oauth_error=${encodeURIComponent(message)}`,
      );
    }
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getCurrentUser(user);
  }

  @Patch('onboarding')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('student')
  saveOnboarding(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: OnboardingDto,
  ) {
    return this.profileService.saveOnboarding(user, dto);
  }

  @Patch('profile')
  @UseGuards(AuthGuard)
  updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.profileService.updateProfile(user, dto);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const rawToken = extractSessionToken(req);
    const result = await this.authService.logout(req.user?.sessionId, rawToken);
    res.clearCookie(SESSION_COOKIE_NAME, getClearSessionCookieOptions());
    return result;
  }
}
