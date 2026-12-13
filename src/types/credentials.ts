import type { UserRole } from "../enums/userRole";

export type Credentials = {
  role: UserRole;
  username: string;
  password: string;
};
