import * as bcrypt from 'bcrypt';

export class PasswordHelper {
  private static readonly SALT_ROUNDS = 10;

  /**
   * Hash a plain text password using bcrypt.
   * @param password Plain text password
   */
  static async hash(password: string): Promise<string> {
    return bcrypt.hash(password, this.SALT_ROUNDS);
  }

  /**
   * Compare a plain text password with a hashed password.
   * @param password Plain text password
   * @param hash Hashed password
   */
  static async compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}
