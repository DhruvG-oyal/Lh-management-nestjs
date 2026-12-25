import { Body, Controller, Get, HttpCode, Post, Res } from '@nestjs/common';
import { CookieOptions, Response } from 'express';
import { LoginDto, SignupDto } from './auth.dto';
import { AuthService } from './auth.service';

const COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true, // JavaScript in the browser can't read it
  sameSite: 'none',
  secure: true,
};
const ONE_DAY = 24 * 60 * 60 * 1000;

// passthrough: true lets us set the cookie on `res` and still simply
// `return` the body, so Nest sends the response for us.
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup')
  async signup(@Body() body: SignupDto, @Res({ passthrough: true }) res: Response) {
    const { user, token } = await this.authService.signup(body);
    res.cookie('jwt', token, { ...COOKIE_OPTIONS, maxAge: ONE_DAY });
    return { message: 'Signup successful', user: { email: user.email, role: user.role } };
  }

  @Post('login')
  @HttpCode(200) // Nest sends 201 for POST by default
  async login(@Body() body: LoginDto, @Res({ passthrough: true }) res: Response) {
    const { user, token } = await this.authService.login(body);
    res.cookie('jwt', token, { ...COOKIE_OPTIONS, maxAge: ONE_DAY });
    return {
      message: 'Login successful',
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  @Get('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('jwt', COOKIE_OPTIONS);
    return { message: 'Logout successful' };
  }
}
