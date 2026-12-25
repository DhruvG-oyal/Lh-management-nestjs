// DTO = Data Transfer Object. It describes the shape of a request body.

export class LoginDto {
  email: string;
  password: string;
}

export class SignupDto {
  email: string;
  password: string;
  role: string;
}
