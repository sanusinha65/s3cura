export interface User {
  userId: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface AuthToken {
  userId: string;
  email: string;
}
