import type { Email, Otp, PhoneNumber, ProfileName } from '../../domain/auth';
import type { SessionId } from '../../store/authState';
import { createFakeAuthService } from '../authService';
import { createMemoryStorage } from '../sessionStorage';

const email = 'a@b.co' as Email;
const phoneNumber = '+919876543210' as PhoneNumber;
const user = { email, phoneNumber };
const asha = 'Asha' as ProfileName;
const good = '123456' as Otp;

describe('fake auth service', () => {
  it('rejects a wrong code as an answer, not an error', async () => {
    const svc = createFakeAuthService();
    await expect(svc.verifyCode(user, '000000' as Otp)).resolves.toEqual({
      kind: 'rejected',
      error: 'That code is not right',
    });
  });

  it('treats an unknown email as a new user', async () => {
    const result = await createFakeAuthService().verifyCode(user, good);
    expect(result.kind).toBe('newUser');
  });

  it('recognises a known email and returns the saved name', async () => {
    const svc = createFakeAuthService({ knownUsers: new Map([[email, asha]]) });
    const result = await svc.verifyCode(user, good);
    expect(result).toMatchObject({ kind: 'knownUser', profileName: asha });
  });

  it('saves a name and returns the full profile', async () => {
    const svc = createFakeAuthService();
    const result = await svc.verifyCode(user, good);
    if (result.kind !== 'newUser') {
      throw new Error('expected a new user');
    }
    await expect(svc.saveName(result.sessionId, asha)).resolves.toEqual({
      ...user,
      profileName: asha,
    });
  });

  it('rejects sendCode and saveName when told to fail', async () => {
    const svc = createFakeAuthService({ failSend: true, failSaveName: true });
    await expect(svc.sendCode(user)).rejects.toThrow();
    await expect(svc.saveName('x' as SessionId, asha)).rejects.toThrow();
  });
});

describe('memory session storage', () => {
  const data = { sessionId: 's1' as SessionId, ...user, profileName: asha };

  it('starts empty, saves, loads and clears', async () => {
    const storage = createMemoryStorage();
    await expect(storage.load()).resolves.toBeNull();
    await storage.save(data);
    await expect(storage.load()).resolves.toEqual(data);
    await storage.clear();
    await expect(storage.load()).resolves.toBeNull();
  });
});
