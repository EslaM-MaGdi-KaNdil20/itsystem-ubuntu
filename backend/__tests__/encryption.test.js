const { encrypt, decrypt } = require('../utils/encryption');

describe('Encryption Utils', () => {
  const testCases = [
    'hello world',
    'P@ssw0rd!123',
    'مرحبا بالعالم', // Arabic text
    'a'.repeat(500), // long string
    '',
  ];

  test.each(testCases)('should encrypt and decrypt: "%s"', (plaintext) => {
    if (plaintext === '') {
      // empty string returns null
      expect(encrypt('')).toBeNull();
      return;
    }
    const encrypted = encrypt(plaintext);
    expect(encrypted).not.toBe(plaintext);
    expect(decrypt(encrypted)).toBe(plaintext);
  });

  it('should return different ciphertext for same plaintext (random IV)', () => {
    const a = encrypt('test');
    const b = encrypt('test');
    expect(a).not.toBe(b); // different IVs
    expect(decrypt(a)).toBe('test');
    expect(decrypt(b)).toBe('test');
  });

  it('should handle plaintext gracefully in decrypt', () => {
    // decrypt should return plaintext if it's not encrypted
    expect(decrypt('not-encrypted-text')).toBe('not-encrypted-text');
  });
});
