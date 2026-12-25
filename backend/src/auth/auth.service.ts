import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User, UsersService } from '../users/users.service';
import { LoginDto, SignupDto } from './auth.dto';

// Signup is public, so people may only register themselves as a gsec.
// Every other role is added directly in the database by an admin.
const SELF_SIGNUP_ROLES = ['gsec'];

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async signup({ email, password, role }: SignupDto) {
    if (!SELF_SIGNUP_ROLES.includes(role)) {
      throw new BadRequestException({ message: 'Invalid role for self-signup' });
    }

    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) {
      throw new BadRequestException({ message: 'Email is already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await this.usersService.create(email, hashedPassword, role);
    return { user, token: await this.createToken(user) };
  }

  async login({ email, password }: LoginDto) {
    const user = await this.usersService.findByEmail(email);
    // Same message for both cases, so nobody can find out which emails exist.
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException({ message: 'Invalid credentials' });
    }
    return { user, token: await this.createToken(user) };
  }

  private createToken(user: User) {
    return this.jwtService.signAsync({ userId: user.id, email: user.email, role: user.role });
  }
}
