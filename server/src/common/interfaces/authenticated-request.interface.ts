import { UserRole } from '../../users/schemas/user.schema.js';

export interface AuthenticatedRequest {
  user: {
    userId: string;
    role: UserRole;
  };
}
