export type AuthSession = {
  token: string;
  refreshToken: string;
  clientSessionId: string;
};

export type SignInResponse = {
  token?: string;
  refreshToken?: string;
  mfaRequired?: boolean;
};
